import { ImageResponse } from "next/og";

export function GET() {
  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", alignItems: "center", justifyContent: "center", background: "#ffffff", color: "#214b3d", fontSize: 72, fontWeight: 700 }}>
      QRPhoto
    </div>,
    { width: 400, height: 120, headers: { "Cache-Control": "public, max-age=86400" } },
  );
}
