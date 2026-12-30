import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { r2Client, R2_BUCKET } from "@/lib/r2/client";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { nanoid } from "nanoid";
import { BRAND_ASSET_PREFIX, brandingAssetPath } from "@/lib/branding-assets";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [event, purchase, operator] = await Promise.all([
      supabase.from("events").select("owner_id").limit(1).maybeSingle(),
      supabase.from("event_purchases").select("stripe_session_id").is("used_at", null).limit(1).maybeSingle(),
      supabase.from("legacy_event_operators").select("user_id").limit(1).maybeSingle(),
    ]);
    if (!event.data && !purchase.data && !operator.data) {
      return NextResponse.json({ error: "An event purchase is required" }, { status: 403 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File;

    if (!(file instanceof File) || file.size > 4 * 1024 * 1024 ||
        !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
      return NextResponse.json({ error: "Choose a JPG, PNG, WebP or GIF image up to 4 MB" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const fileExtension = file.type.split("/")[1];
    const assetName = `${nanoid()}.${fileExtension}`;
    const fileName = BRAND_ASSET_PREFIX + assetName;

    await r2Client.send(
      new PutObjectCommand({
        Bucket: R2_BUCKET,
        Key: fileName,
        Body: buffer,
        ContentType: file.type,
      })
    );

    const publicUrl = brandingAssetPath(assetName);

    return NextResponse.json({ url: publicUrl });
  } catch (error) {
    console.error("Admin upload error:", error);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
