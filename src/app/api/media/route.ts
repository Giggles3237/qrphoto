import { canAccessGuestFeature } from "@/lib/event-access";
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const eventId = searchParams.get("event_id");
  const cursor = searchParams.get("cursor");
  const limit = Math.max(1, Math.min(50, parseInt(searchParams.get("limit") ?? "", 10) || 24));

  if (!eventId || !(await canAccessGuestFeature(eventId, "gallery_enabled"))) {
    return NextResponse.json({ error: "Gallery not found" }, { status: 404 });
  }

  const supabase = createAdminClient();

  let query = supabase
    .from("media")
    .select("*")
    .eq("status", "ready")
    .eq("event_id", eventId)
    .order("uploaded_at", { ascending: false })
    .limit(limit);

  if (cursor) {
    query = query.lt("uploaded_at", cursor);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}
