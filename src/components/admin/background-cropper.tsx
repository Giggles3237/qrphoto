"use client";

import { useState, useCallback } from "react";
import Cropper from "react-easy-crop";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { getCroppedImg } from "@/lib/utils/image-crop";
import { Smartphone, Tablet, Monitor } from "lucide-react";

type BackgroundFit = "contain" | "cover";
type CropPixels = { x: number; y: number; width: number; height: number };
type Device = "desktop" | "tablet" | "mobile";
interface BackgroundCropperProps {
  imageSrc: string;
  initialBlur?: number;
  initialOpacity?: number;
  onSave: (croppedBlob: Blob | null, blur: number, opacity: number, fit: BackgroundFit) => void;
  onClose: () => void;
  backgroundColor: string;
}
const devices: Record<Device, { aspect: number; label: string }> = {
  desktop: { aspect: 16 / 9, label: "Desktop" },
  tablet: { aspect: 3 / 4, label: "Tablet" },
  mobile: { aspect: 9 / 19.5, label: "Phone" },
};

export function BackgroundCropper({
  imageSrc, initialBlur = 0, initialOpacity = 50, onSave, onClose, backgroundColor,
}: BackgroundCropperProps) {
  const [fit, setFit] = useState<BackgroundFit>("contain");
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [blur, setBlur] = useState(initialBlur);
  const [opacity, setOpacity] = useState(initialOpacity);
  const [pixels, setPixels] = useState<CropPixels | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [previewMode, setPreviewMode] = useState<Device>("mobile");
  const [error, setError] = useState("");
  const onCropComplete = useCallback((_area: CropPixels, next: CropPixels) => setPixels(next), []);

  function reset() {
    setFit("contain");
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setPixels(null);
    setError("");
  }

  async function handleSave() {
    if (fit === "contain") {
      onSave(null, blur, opacity, "contain"); // Preserve the full original.
      return;
    }
    if (!pixels) return;
    setIsProcessing(true);
    setError("");
    try {
      const blob = await getCroppedImg(imageSrc, pixels);
      if (!blob) throw new Error("Unable to create crop");
      onSave(blob, blur, opacity, "cover");
    } catch {
      setError("Couldn't save the crop. Try fitting the original image instead.");
    } finally {
      setIsProcessing(false);
    }
  }

  const aspect = devices[previewMode].aspect;

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !isProcessing) onClose(); }}>
      <DialogContent className="max-w-4xl w-[95vw] max-h-[95dvh] overflow-y-auto gap-4">
        <DialogHeader><DialogTitle>Adjust Background</DialogTitle></DialogHeader>
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" variant={fit === "contain" ? "default" : "outline"} onClick={reset}>Fit whole image</Button>
          <Button type="button" variant={fit === "cover" ? "default" : "outline"} onClick={() => { setFit("cover"); setError(""); }}>Crop to fill</Button>
        </div>
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_16rem]">
          <div className="space-y-2 min-w-0">
            <div className="flex items-center justify-center gap-1" aria-label="Preview device">
              {(["mobile", "tablet", "desktop"] as Device[]).map(device => {
                const Icon = device === "mobile" ? Smartphone : device === "tablet" ? Tablet : Monitor;
                return <Button key={device} type="button" size="sm" variant={previewMode === device ? "default" : "outline"}
                  onClick={() => { if (device !== previewMode) { setPreviewMode(device); setCrop({ x: 0, y: 0 }); setPixels(null); } }}
                  aria-pressed={previewMode === device}><Icon className="h-4 w-4" />{devices[device].label}</Button>;
              })}
            </div>
            <div className="h-[min(36dvh,22rem)] w-full flex items-center justify-center bg-muted rounded-md overflow-hidden">
              {fit === "contain" ? (
                <div className="relative overflow-hidden max-w-full max-h-full border border-muted-foreground/30"
                  style={{ aspectRatio: aspect, width: "100%", height: "auto", maxWidth: `min(100%, calc(min(36dvh, 22rem) * ${aspect}))`, backgroundColor: backgroundColor || "#FFFFFF" }}>
                  <img src={imageSrc} alt="Full original background preview" className="w-full h-full object-contain absolute inset-0" style={{ filter: `blur(${blur}px)` }} />
                  <div className="absolute inset-0 pointer-events-none" style={{ backgroundColor: backgroundColor || "#FFFFFF", opacity: opacity / 100 }} />
                </div>
              ) : (
                <div className="relative h-full w-full bg-black overflow-hidden">
                  <Cropper image={imageSrc} crop={crop} zoom={zoom} aspect={aspect}
                    onCropChange={setCrop} onCropComplete={onCropComplete} onZoomChange={setZoom} showGrid={false} />
                </div>
              )}
            </div>
            <p className="text-sm text-muted-foreground">{fit === "contain" ? "The full image is visible on every device; unused space takes your background color." : "Drag or zoom to choose the framing. Other screen shapes may crop the edges."}</p>
          </div>
          <div className="space-y-4">
            {fit === "cover" && (
              <div className="space-y-2">
                <label htmlFor="background-zoom" className="text-sm">Zoom ({Math.round(zoom * 100)}%)</label>
                <input id="background-zoom" type="range" value={zoom} min={1} max={3} step={0.1}
                  onChange={(e) => setZoom(Number(e.target.value))} className="w-full accent-primary" />
                <Button type="button" size="sm" variant="outline" onClick={reset}>Reset to original</Button>
              </div>
            )}
            <div className="space-y-2">
              <label htmlFor="background-blur" className="text-sm">Blur ({blur}px)</label>
              <input id="background-blur" type="range" min="0" max="20" step="1" value={blur}
                onChange={(e) => setBlur(parseInt(e.target.value))} className="w-full accent-primary" />
            </div>
            <div className="space-y-2">
              <label htmlFor="background-opacity" className="text-sm">Overlay opacity ({opacity}%)</label>
              <input id="background-opacity" type="range" min="0" max="100" step="5" value={opacity}
                onChange={(e) => setOpacity(parseInt(e.target.value))} className="w-full accent-primary" />
            </div>
          </div>
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="flex justify-end gap-2 border-t pt-4">
          <Button type="button" variant="outline" onClick={onClose} disabled={isProcessing}>Cancel</Button>
          <Button type="button" onClick={handleSave} disabled={isProcessing || (fit === "cover" && !pixels)}>
            {isProcessing ? "Processing..." : fit === "contain" ? "Use whole image" : "Save crop"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
