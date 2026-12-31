import { zipSync, strToU8 } from "fflate";
import QRCode from "qrcode";
import { designs } from "./design";
import { getEventUrl } from "./site";
import type { BrandTheme } from "@/types";
const formats = [
  ["table-4x6", 1200, 1800],
  ["table-5x7", 1500, 2100],
  ["welcome-8x10", 2400, 3000],
  ["poster-18x24", 2700, 3600],
  ["card-2x3.5", 600, 1050],
  ["invitation", 1080, 1920],
  ["social", 1080, 1080],
] as const;
export async function printKit(
  id: string,
  name: string,
  theme: Partial<BrandTheme>,
) {
  const files: Record<string, Uint8Array> = {};
  const url = getEventUrl(id);
  const qr = QRCode.create(url, { errorCorrectionLevel: "M" }).modules;
  const face =
    designs.find((row) => row[3] === theme.heading_font)?.[4] || "playfair";
  const family =
    getComputedStyle(document.body)
      .getPropertyValue("--font-" + face)
      .trim() || "Georgia";
  await document.fonts.load("48px " + family, name).catch(() => undefined);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("Canvas unavailable");
  for (const [key, w, h] of formats) {
    canvas.width = w;
    canvas.height = h;
    ctx.fillStyle = "#fcf9f2";
    ctx.fillStyle = theme.background_color || "#fcf9f2";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = ctx.fillStyle = theme.accent_color || "#183d35";
    ctx.lineWidth = w * 0.003;
    ctx.strokeRect(0.04 * w, 0.04 * w, 0.92 * w, h - 0.08 * w);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const line = (text: string, y: number, size: number, font = "Arial") => {
      ctx.font = size * w + "px " + font + ", serif";
      ctx.fillText(text, w / 2, y * h, 0.82 * w);
    };
    line("S H A R E   Y O U R   P H O T O S", 0.12, 0.032);
    const words = name.trim().split(/\s+/);
    let split = 0;
    for (let i = 1; i < words.length; i++) {
      if (
        Math.abs(words.slice(0, i).join(" ").length - name.length / 2) <
        Math.abs(split - name.length / 2)
      )
        split = words.slice(0, i).join(" ").length;
    }
    if (name.length > 19 && split) {
      const title = words.join(" ");
      line(title.slice(0, split), 0.21, 0.065, family);
      line(title.slice(split + 1), 0.29, 0.065, family);
    } else line(name, 0.25, 0.085, family);
    const scale = Math.floor(Math.min(w * 0.61, h * 0.42) / (qr.size + 8));
    const side = (qr.size + 8) * scale;
    const left = Math.round((w - side) / 2),
      top = Math.round(0.56 * h - side / 2);
    ctx.save();
    ctx.fillStyle = "white";
    ctx.fillRect(left, top, side, side);
    ctx.fillStyle = "black";
    for (let row = 0; row < qr.size; row++)
      for (let col = 0; col < qr.size; col++)
        if (qr.get(row, col))
          ctx.fillRect(
            left + (4 + col) * scale,
            top + (4 + row) * scale,
            scale,
            scale,
          );
    ctx.restore();
    line("Scan to add your photos", 0.835, 0.047);
    line("No app needed", 0.897, 0.032);
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(Error("Export failed"))),
        "image/png",
      ),
    );
    files[key + ".png"] = new Uint8Array(await blob.arrayBuffer());
  }
  canvas.width = canvas.height = 0;
  files["Read me.txt"] = strToU8(
    "Print at the dimensions in the filenames (inches), without cropping. The poster is 150 pixels per inch and the smaller prints are 300. Scan a sample before printing the full set. For digital invitations, include this clickable link alongside the image.\n" +
      url,
  );
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([new Uint8Array(zipSync(files, { level: 0 }))], {
      type: "application/zip",
    }),
  );
  link.download = id + "-print-kit.zip";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}
