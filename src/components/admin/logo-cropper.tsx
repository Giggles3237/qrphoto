"use client";

import { useState, useCallback } from "react";
import Cropper from "react-easy-crop";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { getCroppedImg } from "@/lib/utils/image-crop";

interface LogoCropperProps {
  imageSrc: string;
  onCropComplete: (croppedBlob: Blob | null) => void;
  onClose: () => void;
}

type CropPixels = { x: number; y: number; width: number; height: number };

export function LogoCropper({ imageSrc, onCropComplete, onClose }: LogoCropperProps) {
  const [mode, setMode] = useState<"fit" | "crop">("fit");
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [pixels, setPixels] = useState<CropPixels | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState("");
  const onCropCompleteInternal = useCallback((_area: CropPixels, next: CropPixels) => setPixels(next), []);

  function reset() {
    setMode("fit");
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setPixels(null);
    setError("");
  }

  async function handleSave() {
    if (mode === "fit") {
      onCropComplete(null); // Reuse the unchanged original, without exporting pixels.
      return;
    }
    if (!pixels) return;
    setIsProcessing(true);
    setError("");
    try {
      const blob = await getCroppedImg(imageSrc, pixels);
      if (!blob) throw new Error("Unable to create crop");
      onCropComplete(blob);
    } catch {
      setError("Couldn't save this crop. Try fitting the original image instead.");
    } finally {
      setIsProcessing(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !isProcessing) onClose(); }}>
      <DialogContent className="max-w-2xl max-h-[92dvh] overflow-y-auto">
        <DialogHeader><DialogTitle>Adjust Logo</DialogTitle></DialogHeader>
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" variant={mode === "fit" ? "default" : "outline"} onClick={reset}>Fit whole image</Button>
          <Button type="button" variant={mode === "crop" ? "default" : "outline"} onClick={() => { setMode("crop"); setError(""); }}>Circle crop</Button>
        </div>
        <div className="relative h-[min(40dvh,24rem)] w-full bg-muted overflow-hidden rounded-md">
          {mode === "fit" ? (
            <img src={imageSrc} alt="Full original logo preview" className="h-full w-full object-contain p-4" />
          ) : (
            <Cropper image={imageSrc} crop={crop} zoom={zoom} aspect={1} cropShape="round"
              showGrid={false} onCropChange={setCrop} onCropComplete={onCropCompleteInternal} onZoomChange={setZoom} />
          )}
        </div>
        {mode === "fit" ? (
          <p className="text-sm text-muted-foreground">Keeps the entire original logo, including its edges. No cropping or re-upload.</p>
        ) : (
          <div className="space-y-2">
            <label htmlFor="logo-zoom" className="text-sm text-muted-foreground">Zoom</label>
            <input id="logo-zoom" type="range" value={zoom} min={1} max={3} step={0.1}
              onChange={(e) => setZoom(Number(e.target.value))} className="w-full accent-primary" />
            <Button type="button" size="sm" variant="outline" onClick={reset}>Reset to original</Button>
          </div>
        )}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={isProcessing}>Cancel</Button>
          <Button type="button" onClick={handleSave} disabled={isProcessing || (mode === "crop" && !pixels)}>
            {isProcessing ? "Processing..." : mode === "fit" ? "Use whole image" : "Save crop"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
