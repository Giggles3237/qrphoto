import { canManageEvent } from "@/lib/event-access";
import { after, NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateDownloadUrl } from "@/lib/r2/presign";
import { createEventZip, createSelectionZip } from "@/lib/media/create-zip";

interface DownloadRequestBody {
  mediaIds?: unknown;
  downloadName?: unknown;
}

function slugifyFileName(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);
}

function normalizeZipName(value: unknown) {
  if (typeof value !== "string") return null;

  const withoutExtension = value.replace(/\.zip$/i, "");
  const slug = slugifyFileName(withoutExtension);
  if (!slug) return null;

  return `${slug}.zip`;
}

async function getEventName(
  admin: ReturnType<typeof createAdminClient>,
  eventId: string
) {
  const { data } = await admin
    .from("events")
    .select("name")
    .eq("id", eventId)
    .single();

  return typeof data?.name === "string" ? data.name : "event";
}

async function getEventMediaCount(
  admin: ReturnType<typeof createAdminClient>,
  eventId: string
) {
  const { count } = await admin
    .from("media")
    .select("id", { count: "exact", head: true })
    .eq("event_id", eventId);

  return count ?? 0;
}

function isStaleDownloadJob(job: { updated_at?: string | null }) {
  if (!job.updated_at) return false;

  const updatedAt = Date.parse(job.updated_at);
  if (Number.isNaN(updatedAt)) return false;

  return Date.now() - updatedAt > 90 * 1000;
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ eventId: string }> }
) {
  const { eventId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!(await canManageEvent(supabase, eventId))) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }

  let mediaIds: string[] = [];
  let requestedDownloadName: string | null = null;
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    const body = (await request.json().catch(() => null)) as
      | DownloadRequestBody
      | null;

    if (Array.isArray(body?.mediaIds)) {
      mediaIds = body.mediaIds.filter(
        (value): value is string => typeof value === "string" && value.length > 0
      );
    }

    requestedDownloadName = normalizeZipName(body?.downloadName);
  }

  const admin = createAdminClient();

  if (mediaIds.length > 0) {
    try {
      const eventName = await getEventName(admin, eventId);
      const downloadName =
        requestedDownloadName ??
        `${slugifyFileName(eventName) || "event"}-photos.zip`;
      const result = await createSelectionZip(eventId, mediaIds, {
        downloadName,
      });
      const downloadUrl = await generateDownloadUrl(
        result.objectKey,
        3600,
        result.downloadName
      );

      return NextResponse.json({
        status: "ready",
        fileCount: result.fileCount,
        totalFileCount: result.fileCount,
        totalBytes: result.totalBytes,
        downloadName: result.downloadName,
        downloadUrl,
        expiresAt: result.expiresAt,
      });
    } catch (error) {
      return NextResponse.json(
        {
          error:
            error instanceof Error ? error.message : "Failed to create download",
        },
        { status: 500 }
      );
    }
  }

  // Check if there's already an active job
  const { data: existingJob } = await admin
    .from("download_jobs")
    .select("*")
    .eq("event_id", eventId)
    .in("status", ["pending", "processing"])
    .single();

  if (existingJob && !isStaleDownloadJob(existingJob)) {
    return NextResponse.json({
      jobId: existingJob.id,
      status: existingJob.status,
      fileCount: existingJob.file_count,
      totalBytes: existingJob.total_bytes,
      totalFileCount: await getEventMediaCount(admin, eventId),
    });
  }

  if (existingJob) {
    await admin
      .from("download_jobs")
      .update({
        status: "failed",
        error: "Download job became stale before finishing",
      })
      .eq("id", existingJob.id);
  }

  // Create a new job
  const { data: job, error } = await admin
    .from("download_jobs")
    .insert({ event_id: eventId, status: "pending" })
    .select()
    .single();

  if (error || !job) {
    return NextResponse.json(
      { error: "Failed to create download job" },
      { status: 500 }
    );
  }

  after(async () => {
    await createEventZip(eventId, job.id);
  });

  return NextResponse.json({
    jobId: job.id,
    status: "pending",
    fileCount: 0,
    totalBytes: 0,
    totalFileCount: await getEventMediaCount(admin, eventId),
  });
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ eventId: string }> }
) {
  const { eventId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!(await canManageEvent(supabase, eventId))) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }

  const jobId = request.nextUrl.searchParams.get("jobId");

  const admin = createAdminClient();

  let query = admin.from("download_jobs").select("*").eq("event_id", eventId);

  if (jobId) {
    query = query.eq("id", jobId);
  } else {
    query = query.order("created_at", { ascending: false }).limit(1);
  }

  const { data: job } = await query.single();

  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  if (
    (job.status === "pending" || job.status === "processing") &&
    isStaleDownloadJob(job)
  ) {
    await admin
      .from("download_jobs")
      .update({
        status: "failed",
        error: "Download job stopped before finishing. Please try again.",
      })
      .eq("id", job.id);

    return NextResponse.json({
      jobId: job.id,
      status: "failed",
      fileCount: job.file_count,
      totalFileCount: await getEventMediaCount(admin, eventId),
      totalBytes: job.total_bytes,
      error: "Download job stopped before finishing. Please try again.",
    });
  }

  const response: Record<string, unknown> = {
    jobId: job.id,
    status: job.status,
    fileCount: job.file_count,
    totalFileCount: await getEventMediaCount(admin, eventId),
    totalBytes: job.total_bytes,
    error: job.error,
  };

  if (job.status === "ready" && job.object_key) {
    const eventName = await getEventName(admin, eventId);
    const downloadName = `${slugifyFileName(eventName) || "event"}-photos.zip`;
    response.downloadName = downloadName;
    response.downloadUrl = await generateDownloadUrl(
      job.object_key,
      3600,
      downloadName
    );
  }

  return NextResponse.json(response);
}
