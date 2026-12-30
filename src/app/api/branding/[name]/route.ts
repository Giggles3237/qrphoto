import { GetObjectCommand } from "@aws-sdk/client-s3";
import { r2Client, R2_BUCKET } from "@/lib/r2/client";
import { BRAND_ASSET_PREFIX, isBrandAssetName } from "@/lib/branding-assets";

export const runtime = "nodejs";

const IMAGE_TYPES: Record<string, string> = {
  jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif",
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const { name } = await params;
  // This endpoint serves ONLY anonymous, random branding-upload keys,
  // never arbitrary R2 keys or guest photos under events/.
  if (!isBrandAssetName(name)) return new Response(null, { status: 404 });

  try {
    const object = await r2Client.send(new GetObjectCommand({
      Bucket: R2_BUCKET,
      Key: BRAND_ASSET_PREFIX + name,
    }));
    const type = IMAGE_TYPES[name.split(".").at(-1) ?? ""];
    const size = object.ContentLength ?? 0;
    if (!object.Body || !type || object.ContentType !== type || size <= 0 || size > 4 * 1024 * 1024) {
      return new Response(null, { status: 404 });
    }
    const bytes = await object.Body.transformToByteArray();
    if (bytes.byteLength !== size) return new Response(null, { status: 502 });
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": type,
        "Content-Length": String(size),
        "Cache-Control": "public, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    const error = err as { name?: string; $metadata?: { httpStatusCode?: number } };
    if (error.name === "NoSuchKey" || error.$metadata?.httpStatusCode === 404) {
      return new Response(null, { status: 404 });
    }
    return new Response(null, { status: 502 });
  }
}
