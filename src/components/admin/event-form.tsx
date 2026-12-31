"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Upload, X, Crop, RotateCcw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { LogoCropper } from "./logo-cropper";
import { BackgroundCropper } from "./background-cropper";
import { BRAND_THEMES } from "@/lib/brands/themes";
import { displayBrandAssetUrl } from "@/lib/branding-assets";
import type { Event, BrandKey, PrivacyMode } from "@/types";
import { getPaletteSync } from "colorthief";

import { key, themeFor, type Draft } from "@/lib/design";

interface EventFormProps {
  draft?: Draft;
  event?: Event;
  mode: "create" | "edit";
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function EventForm({ event, mode, draft }: EventFormProps) {
  const router = useRouter();
  const design = draft ? themeFor(draft) : undefined;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isUploadingBackground, setIsUploadingBackground] = useState(false);
  const [isExtractingColors, setIsExtractingColors] = useState(false);
  const [showCropper, setShowCropper] = useState(false);
  const [showBgCropper, setShowBgCropper] = useState(false);

  const [name, setName] = useState(event?.name ?? draft?.name ?? "");
  const [slug, setSlug] = useState(event?.id ?? (draft ? (slugify(draft.name).slice(0,48) || "event") + "-" + draft.saved.toString(36) : ""));
  const [brandKey, setBrandKey] = useState<BrandKey>(
    (event?.brand_key as BrandKey) ?? "default"
  );
  const [uploadEnabled, setUploadEnabled] = useState(
    event?.upload_enabled ?? true
  );
  const [galleryEnabled, setGalleryEnabled] = useState(
    event?.gallery_enabled ?? draft?.gallery ?? false
  );
  const [guestBookEnabled, setGuestBookEnabled] = useState(
    event?.guest_book_enabled ?? false
  );
  const [privacyMode, setPrivacyMode] = useState<PrivacyMode>(
    (event?.privacy_mode as PrivacyMode) ?? "unlisted"
  );
  const [passcode, setPasscode] = useState("");
  const [maxFileSize, setMaxFileSize] = useState(event?.max_file_size_mb ?? 20);
  const [startsAt, setStartsAt] = useState(event?.starts_at?.slice(0, 16) ?? "");
  const [endsAt, setEndsAt] = useState(event?.ends_at?.slice(0, 16) ?? "");

  // Theme overrides
  const [logoUrl, setLogoUrl] = useState(
    displayBrandAssetUrl((event?.theme as Record<string, string>)?.logo_url) ?? ""
  );
  const [logoOriginalUrl, setLogoOriginalUrl] = useState(
    displayBrandAssetUrl(event?.theme.logo_original_url ?? event?.theme.logo_url) ?? ""
  );
  const [logoRounded, setLogoRounded] = useState<boolean>(event?.theme.logo_rounded ?? false);
  const [headingText, setHeadingText] = useState(
    (event?.theme as Record<string, string>)?.heading_text ?? design?.heading_text ?? ""
  );
  const [subheadingText, setSubheadingText] = useState(
    (event?.theme as Record<string, string>)?.subheading_text ?? design?.subheading_text ?? ""
  );
  const [primaryColor, setPrimaryColor] = useState(
    (event?.theme as Record<string, string>)?.primary_color ?? design?.primary_color ?? ""
  );
  const [accentColor, setAccentColor] = useState(
    (event?.theme as Record<string, string>)?.accent_color ?? design?.accent_color ?? ""
  );
  const [backgroundColor, setBackgroundColor] = useState(
    (event?.theme as Record<string, string>)?.background_color ?? design?.background_color ?? ""
  );
  const [backgroundUrl, setBackgroundUrl] = useState(
    displayBrandAssetUrl((event?.theme as Record<string, string>)?.background_url) ?? ""
  );
  const [backgroundOriginalUrl, setBackgroundOriginalUrl] = useState(
    displayBrandAssetUrl(event?.theme.background_original_url ?? event?.theme.background_url) ?? ""
  );
  const [backgroundFit, setBackgroundFit] = useState<"contain" | "cover">(
    event?.theme.background_fit ?? (event ? "cover" : "contain")
  );
  const [shareText, setShareText] = useState(
    (event?.theme as Record<string, string>)?.share_text ?? ""
  );
  const [backgroundBlur, setBackgroundBlur] = useState<number>(
    (event?.theme as Record<string, any>)?.background_blur ?? 0
  );
  const [backgroundOpacity, setBackgroundOpacity] = useState<number>(
    (event?.theme as Record<string, any>)?.background_opacity ?? 50
  );
  const [headingFont, setHeadingFont] = useState(
    (event?.theme as Record<string, string>)?.heading_font ?? design?.heading_font ?? "Playfair Display"
  );
  const [bodyFont, setBodyFont] = useState(
    (event?.theme as Record<string, string>)?.body_font ?? "Inter"
  );

  function handleNameChange(value: string) {
    setName(value);
    if (mode === "create") {
      setSlug(slugify(value));
    }
  }

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingLogo(true);
    setError(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Upload failed");
      }

      setLogoUrl(data.url);
      setLogoOriginalUrl(data.url);
      setLogoRounded(false);
      toast.success("Original logo uploaded");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to upload logo";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsUploadingLogo(false);
    }
  }

  async function handleCroppedLogo(croppedBlob: Blob | null) {
    setShowCropper(false);
    setError(null);
    if (!croppedBlob) {
      setLogoUrl(logoOriginalUrl || logoUrl);
      setLogoRounded(false);
      toast.success("Full original logo selected");
      return;
    }
    setIsUploadingLogo(true);

    const formData = new FormData();
    const filename = `logo-${Date.now()}.png`;
    formData.append("file", new File([croppedBlob], filename, { type: "image/png" }));

    try {
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Upload failed");
      }

      setLogoUrl(data.url);
      setLogoRounded(true);
      toast.success("Logo cropped and uploaded successfully");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to upload cropped logo";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsUploadingLogo(false);
    }
  }

  async function handleBackgroundUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingBackground(true);
    setError(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Upload failed");
      }

      setBackgroundUrl(data.url);
      setBackgroundOriginalUrl(data.url);
      setBackgroundFit("contain");
      toast.success("Original background uploaded");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to upload background";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsUploadingBackground(false);
    }
  }

  async function handleCroppedBackground(
    croppedBlob: Blob | null,
    blur: number,
    opacity: number,
    fit: "contain" | "cover"
  ) {
    setShowBgCropper(false);

    if (croppedBlob) {
      setIsUploadingBackground(true);
      setError(null);

      const formData = new FormData();
      const filename = `bg-${Date.now()}.png`;
      formData.append(
        "file",
        new File([croppedBlob], filename, { type: "image/png" })
      );

      try {
        const res = await fetch("/api/admin/upload", {
          method: "POST",
          body: formData,
        });

        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || "Upload failed");
        }

        setBackgroundUrl(data.url);
        setBackgroundFit(fit);
        setBackgroundBlur(blur);
        setBackgroundOpacity(opacity);
        toast.success("Background crop applied; original retained");
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Failed to upload cropped background";
        setError(msg);
        toast.error(msg);
      } finally {
        setIsUploadingBackground(false);
      }
    } else {
      setBackgroundUrl(backgroundOriginalUrl || backgroundUrl);
      setBackgroundFit(fit);
      setBackgroundBlur(blur);
      setBackgroundOpacity(opacity);
      toast.success("Full original background selected");
    }
  }

  function resetColors() {
    const defaults = BRAND_THEMES[brandKey] || BRAND_THEMES.default;
    setPrimaryColor(defaults.primary_color);
    setAccentColor(defaults.accent_color);
    setBackgroundColor(defaults.background_color || "#FFFFFF");
    setBackgroundBlur(defaults.background_blur || 0);
    setBackgroundOpacity(defaults.background_opacity ?? 50);
    setHeadingFont(defaults.heading_font || "Playfair Display");
    setBodyFont(defaults.body_font || "Inter");
    toast.info(`Colors and fonts reset to ${brandKey} defaults`);
  }

  async function handleInvitationUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsExtractingColors(true);
    const reader = new FileReader();

    reader.onload = async (event) => {
      const img = new Image();
      img.crossOrigin = "Anonymous";
      img.onload = () => {
        try {
          const palette = getPaletteSync(img, { colorCount: 5 });
          
          if (palette && palette.length >= 3) {
            // 1. Dominant -> Primary
            const primary = palette[0].hex();
            
            // 2. Find a light color for background (Lightness > 80)
            const lightColor = palette.find(c => c.hsl().l > 80) || palette[1];
            const bg = lightColor.hex();
            
            // 3. Find a vibrant color for accent (using the 3rd color in palette)
            const accent = palette[2].hex();

            setPrimaryColor(primary);
            setBackgroundColor(bg);
            setAccentColor(accent);
            toast.success("Magic theme applied from invitation!");
          }
        } catch (err) {
          console.error(err);
          toast.error("Could not extract colors from this image.");
        } finally {
          setIsExtractingColors(false);
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isUploadingLogo || isUploadingBackground) return;
    setLoading(true);
    setError(null);

    const theme: Record<string, any> = {};
    if (logoUrl) theme.logo_url = logoUrl;
    if (logoOriginalUrl) theme.logo_original_url = logoOriginalUrl;
    theme.logo_rounded = logoRounded;
    if (headingText) theme.heading_text = headingText;
    if (subheadingText) theme.subheading_text = subheadingText;
    if (primaryColor) theme.primary_color = primaryColor;
    if (accentColor) theme.accent_color = accentColor;
    if (backgroundColor) theme.background_color = backgroundColor;
    if (backgroundUrl) theme.background_url = backgroundUrl;
    if (backgroundOriginalUrl) theme.background_original_url = backgroundOriginalUrl;
    theme.background_fit = backgroundFit;
    theme.background_blur = backgroundBlur;
    theme.background_opacity = backgroundOpacity;
    theme.heading_font = headingFont;
    theme.body_font = bodyFont;
    if (shareText) theme.share_text = shareText;

    const payload: Record<string, unknown> = {
      name,
      brand_key: brandKey,
      theme,
      upload_enabled: uploadEnabled,
      gallery_enabled: galleryEnabled,
      guest_book_enabled: guestBookEnabled,
      privacy_mode: privacyMode,
      max_file_size_mb: maxFileSize,
      starts_at: startsAt ? new Date(startsAt).toISOString() : null,
      ends_at: endsAt ? new Date(endsAt).toISOString() : null,
    };

    if (mode === "create") {
      payload.id = slug;
    }

    if (passcode && privacyMode === "passcode") {
      payload.passcode = passcode;
    }

    try {
      const url =
        mode === "create"
          ? "/api/events"
          : `/api/events/${event!.id}`;
      const method = mode === "create" ? "POST" : "PATCH";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        const msg = data.error || "Something went wrong";
        setError(msg);
        toast.error(msg);
        setLoading(false);
        return;
      }

      toast.success(
        mode === "create"
          ? "Event created successfully"
          : "Event saved successfully"
      );

      if (mode === "create") {
        if (draft) { try { localStorage.removeItem(key); } catch {} }
        router.push(`/admin/events/${data.id}`);
      } else {
        setLoading(false);
        router.refresh();
      }
    } catch (err) {
      const msg = "Network error";
      setError(msg);
      toast.error(msg);
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl">
      {error && (
        <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Event Details</CardTitle>
          <CardDescription>Basic information about the event</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Event Name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="BMW Summer Drive 2025"
              required
            />
          </div>

          {mode === "create" && (
            <div className="space-y-2">
              <Label htmlFor="slug">URL Slug</Label>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">/e/</span>
                <Input
                  id="slug"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="bmw-summer-drive-2025"
                  required
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Cannot be changed after creation (used in QR codes)
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Brand</Label>
              <Select
                value={brandKey}
                onValueChange={(v) => setBrandKey(v as BrandKey)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bmw">BMW</SelectItem>
                  <SelectItem value="mini">MINI</SelectItem>
                  <SelectItem value="personal">Personal</SelectItem>
                  <SelectItem value="default">Default</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Privacy</Label>
              <Select
                value={privacyMode}
                onValueChange={(v) => setPrivacyMode(v as PrivacyMode)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="public">Public</SelectItem>
                  <SelectItem value="unlisted">Unlisted</SelectItem>
                  <SelectItem value="passcode">Passcode</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {privacyMode === "passcode" && (
            <div className="space-y-2">
              <Label htmlFor="passcode">
                Passcode{mode === "edit" ? " (leave blank to keep current)" : ""}
              </Label>
              <Input
                id="passcode"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter event passcode"
                minLength={4}
                required={mode === "create"}
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="starts">Starts At (optional)</Label>
              <Input
                id="starts"
                type="datetime-local"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ends">Ends At (optional)</Label>
              <Input
                id="ends"
                type="datetime-local"
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Features</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium text-sm">Photo Uploads</div>
              <div className="text-xs text-muted-foreground">
                Allow guests to upload photos
              </div>
            </div>
            <Button
              type="button"
              variant={uploadEnabled ? "default" : "outline"}
              size="sm"
              onClick={() => setUploadEnabled(!uploadEnabled)}
            >
              {uploadEnabled ? "Enabled" : "Disabled"}
            </Button>
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium text-sm">Photo Gallery</div>
              <div className="text-xs text-muted-foreground">
                Show a gallery of uploaded photos
              </div>
            </div>
            <Button
              type="button"
              variant={galleryEnabled ? "default" : "outline"}
              size="sm"
              onClick={() => setGalleryEnabled(!galleryEnabled)}
            >
              {galleryEnabled ? "Enabled" : "Disabled"}
            </Button>
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium text-sm">Digital Guest Book</div>
              <div className="text-xs text-muted-foreground">
                Allow guests to leave text messages
              </div>
            </div>
            <Button
              type="button"
              variant={guestBookEnabled ? "default" : "outline"}
              size="sm"
              onClick={() => setGuestBookEnabled(!guestBookEnabled)}
            >
              {guestBookEnabled ? "Enabled" : "Disabled"}
            </Button>
          </div>

          <Separator />

          <div className="space-y-2">
            <Label htmlFor="maxSize">Max File Size (MB)</Label>
            <Input
              id="maxSize"
              type="number"
              min={1}
              max={50}
              value={maxFileSize}
              onChange={(e) => setMaxFileSize(parseInt(e.target.value, 10))}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Theme Overrides</CardTitle>
          <CardDescription>
            Override the default brand theme for this event
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="logo">Event Logo</Label>
            <div className="flex items-center gap-4">
              {logoUrl ? (
                <div className="flex flex-col gap-2">
                  <div className="relative group">
                    <div className={`h-20 w-20 bg-muted border overflow-hidden flex items-center justify-center ${logoRounded ? 'rounded-full' : 'rounded-lg p-2'}`}>
                      <img
                        src={logoUrl}
                        alt="Logo Preview"
                        className={logoRounded ? "h-full w-full object-cover" : "max-h-full max-w-full object-contain"}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => { setLogoUrl(""); setLogoOriginalUrl(""); }}
                      className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-1 shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-[10px] gap-1 px-2"
                    onClick={() => setShowCropper(true)}
                  >
                    <Crop className="h-3 w-3" />
                    Adjust Logo
                  </Button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center h-20 w-20 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted transition-colors">
                  <div className="flex flex-col items-center justify-center py-2">
                    <Upload className="h-6 w-6 text-muted-foreground" />
                    <span className="text-[10px] text-muted-foreground mt-1">
                      Upload
                    </span>
                  </div>
                  <input
                    type="file"
                    className="hidden"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    disabled={isUploadingLogo}
                  />
                </label>
              )}
              <div className="flex-1 text-xs text-muted-foreground">
                {isUploadingLogo ? (
                  <p className="animate-pulse">Processing...</p>
                ) : (
                  <>
                    <p className="font-medium text-foreground mb-1">
                      {logoUrl ? "Logo uploaded" : "No logo selected"}
                    </p>
                    <p>Transparent PNG or SVG works best.</p>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="background-image">Background Image</Label>
            <div className="flex items-center gap-4">
              {backgroundUrl ? (
                <div className="flex flex-col gap-2">
                  <div className="relative group">
                    <div className="h-20 w-32 bg-muted rounded-lg border overflow-hidden flex items-center justify-center">
                      <img
                        src={backgroundUrl}
                        alt="Background Preview"
                        className={`h-full w-full ${backgroundFit === "contain" ? "object-contain" : "object-cover"}`}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => { setBackgroundUrl(""); setBackgroundOriginalUrl(""); }}
                      className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-1 shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-[10px] gap-1 px-2"
                    onClick={() => setShowBgCropper(true)}
                  >
                    <Crop className="h-3 w-3" />
                    Adjust Background
                  </Button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center h-20 w-32 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted transition-colors">
                  <div className="flex flex-col items-center justify-center py-2">
                    <Upload className="h-6 w-6 text-muted-foreground" />
                    <span className="text-[10px] text-muted-foreground mt-1">
                      Upload BG
                    </span>
                  </div>
                  <input
                    type="file"
                    className="hidden"
                    accept="image/*"
                    onChange={handleBackgroundUpload}
                    disabled={isUploadingBackground}
                  />
                </label>
              )}
              <div className="flex-1 text-xs text-muted-foreground">
                {isUploadingBackground ? (
                  <p className="animate-pulse">Uploading...</p>
                ) : (
                  <>
                    <p className="font-medium text-foreground mb-1">
                      {backgroundUrl ? "Background set" : "No background image"}
                    </p>
                    <p>High resolution photos work best.</p>
                  </>
                )}
              </div>
            </div>
          </div>

          {showCropper && logoUrl && (
            <LogoCropper
              imageSrc={logoOriginalUrl || logoUrl}
              onCropComplete={handleCroppedLogo}
              onClose={() => setShowCropper(false)}
            />
          )}

          {showBgCropper && backgroundUrl && (
            <BackgroundCropper
              imageSrc={backgroundOriginalUrl || backgroundUrl}
              initialBlur={backgroundBlur}
              initialOpacity={backgroundOpacity}
              backgroundColor={backgroundColor}
              onSave={handleCroppedBackground}
              onClose={() => setShowBgCropper(false)}
            />
          )}

          <div className="space-y-2">
            <Label htmlFor="heading">Heading Text</Label>
            <Input
              id="heading"
              value={headingText}
              onChange={(e) => setHeadingText(e.target.value)}
              placeholder="Leave blank for brand default"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="subheading">Subheading Text</Label>
            <Textarea
              id="subheading"
              value={subheadingText}
              onChange={(e) => setSubheadingText(e.target.value)}
              placeholder="Leave blank for brand default"
              rows={2}
            />
          </div>

          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between">
              <Label>Smart Wedding Themes</Label>
              <label className="cursor-pointer">
                <div className="flex items-center gap-1 text-xs font-medium text-primary hover:text-primary/80 transition-colors">
                  <Sparkles className="h-3 w-3" />
                  {isExtractingColors ? "Analyzing..." : "Magic Theme from Invitation"}
                </div>
                <input
                  type="file"
                  className="hidden"
                  accept="image/*"
                  onChange={handleInvitationUpload}
                  disabled={isExtractingColors}
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-3">
              {[
                { name: "Rose Gold", primary: "#B76E79", accent: "#EACDC2", bg: "#FFF5F6", heading: "Cormorant Garamond", body: "Montserrat" },
                { name: "Modern Sage", primary: "#87A96B", accent: "#D4E0D2", bg: "#F4F9F0", heading: "Lora", body: "Open Sans" },
                { name: "Dusty Blue", primary: "#5D8AA8", accent: "#BCD4E6", bg: "#F0F7FA", heading: "Playfair Display", body: "Source Sans Pro" },
                { name: "Midnight", primary: "#1A2238", accent: "#FFD700", bg: "#F8F9FA", heading: "Cinzel", body: "Lato" },
                { name: "Champagne", primary: "#D4AF37", accent: "#EED971", bg: "#FCFBF0", heading: "Sacramento", body: "Inter" },
                { name: "Emerald", primary: "#046307", accent: "#A5D6A7", bg: "#F0F9F0", heading: "Playfair Display", body: "Montserrat" },
                { name: "Burgundy", primary: "#800020", accent: "#D0A9AA", bg: "#FFF0F2", heading: "Cormorant Garamond", body: "Lato" },
                { name: "Lavender", primary: "#967BB6", accent: "#E6E6FA", bg: "#F9F7FC", heading: "Alex Brush", body: "Open Sans" },
              ].map((theme) => (
                <button
                  key={theme.name}
                  type="button"
                  onClick={() => {
                    setPrimaryColor(theme.primary);
                    setAccentColor(theme.accent);
                    setBackgroundColor(theme.bg);
                    setHeadingFont(theme.heading);
                    setBodyFont(theme.body);
                    toast.info(`Applied ${theme.name} theme`);
                  }}
                  className="group relative flex flex-col items-center gap-2"
                >
                  <div className="flex -space-x-2 transition-transform group-hover:scale-105">
                    <div
                      className="h-10 w-10 rounded-full border-2 border-white shadow-sm"
                      style={{ backgroundColor: theme.primary }}
                    />
                    <div
                      className="h-10 w-10 rounded-full border-2 border-white shadow-sm"
                      style={{ backgroundColor: theme.bg }}
                    />
                  </div>
                  <span className="text-[10px] font-medium text-muted-foreground">{theme.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={resetColors}
              className="h-8 text-xs gap-2 text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="h-3 w-3" />
              Reset to Defaults
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="primary">Primary Color</Label>
              <div className="flex gap-2">
                <div className="relative h-10 w-10 shrink-0">
                  <input
                    type="color"
                    value={primaryColor || "#6366F1"}
                    onChange={(e) => setPrimaryColor(e.target.value.toUpperCase())}
                    className="absolute inset-0 opacity-0 w-full h-full cursor-pointer z-10"
                  />
                  <div
                    className="absolute inset-0 rounded border shadow-sm"
                    style={{ backgroundColor: primaryColor || "#6366F1" }}
                  />
                </div>
                <Input
                  id="primary"
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value.toUpperCase())}
                  placeholder="#1C69D4"
                  className="font-mono uppercase"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="accent">Accent Color</Label>
              <div className="flex gap-2">
                <div className="relative h-10 w-10 shrink-0">
                  <input
                    type="color"
                    value={accentColor || "#FFFFFF"}
                    onChange={(e) => setAccentColor(e.target.value.toUpperCase())}
                    className="absolute inset-0 opacity-0 w-full h-full cursor-pointer z-10"
                  />
                  <div
                    className="absolute inset-0 rounded border shadow-sm"
                    style={{ backgroundColor: accentColor || "#FFFFFF" }}
                  />
                </div>
                <Input
                  id="accent"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value.toUpperCase())}
                  placeholder="#FFFFFF"
                  className="font-mono uppercase"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Heading Font</Label>
              <Select value={headingFont} onValueChange={setHeadingFont}>
                <SelectTrigger className="rounded-full">
                  <SelectValue placeholder="Select font" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Playfair Display">Playfair Display (Classic)</SelectItem>
                  <SelectItem value="Cormorant Garamond">Cormorant Garamond (Elegant)</SelectItem>
                  <SelectItem value="Sacramento">Sacramento (Handwritten)</SelectItem>
                  <SelectItem value="Alex Brush">Alex Brush (Script)</SelectItem>
                  <SelectItem value="Cinzel">Cinzel (Sophisticated)</SelectItem>
                  <SelectItem value="Lora">Lora (Minimalist)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Body Font</Label>
              <Select value={bodyFont} onValueChange={setBodyFont}>
                <SelectTrigger className="rounded-full">
                  <SelectValue placeholder="Select font" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Inter">Inter (Clean)</SelectItem>
                  <SelectItem value="Source Sans Pro">Source Sans Pro (Modern)</SelectItem>
                  <SelectItem value="Montserrat">Montserrat (Stylish)</SelectItem>
                  <SelectItem value="Open Sans">Open Sans (Readable)</SelectItem>
                  <SelectItem value="Lato">Lato (Soft)</SelectItem>
                  <SelectItem value="Geist">Geist (Default)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="background">Background Color</Label>
            <div className="flex gap-2">
              <div className="relative h-10 w-10 shrink-0">
                <input
                  type="color"
                  value={backgroundColor || "#FFFFFF"}
                  onChange={(e) => setBackgroundColor(e.target.value.toUpperCase())}
                  className="absolute inset-0 opacity-0 w-full h-full cursor-pointer z-10"
                />
                <div
                  className="absolute inset-0 rounded border shadow-sm"
                  style={{ backgroundColor: backgroundColor || "#FFFFFF" }}
                />
              </div>
              <Input
                id="background"
                value={backgroundColor}
                onChange={(e) => setBackgroundColor(e.target.value.toUpperCase())}
                placeholder="#FFFFFF"
                className="font-mono uppercase"
              />
            </div>
            <p className="text-[10px] text-muted-foreground">
              This will be used as the base background for all event pages.
            </p>
          </div>

          <div className="space-y-2 pt-2 border-t border-muted">
            <Label htmlFor="shareText">Social Sharing Text</Label>
            <Textarea
              id="shareText"
              value={shareText}
              onChange={(e) => setShareText(e.target.value)}
              placeholder="Check out our wedding photos! #OurWedding #QRPhoto"
              rows={2}
            />
            <p className="text-[10px] text-muted-foreground">
              Pre-filled text and hashtags for when guests share to Facebook or other apps.
            </p>
          </div>

          {/* Live Preview Section */}
          <div className="pt-6 border-t border-muted mt-4">
            <Label className="text-xs uppercase tracking-widest text-muted-foreground mb-4 block">Live Style Preview</Label>
            <div 
              className="rounded-2xl p-8 border shadow-inner transition-all duration-500 overflow-hidden relative"
              style={{ 
                backgroundColor: backgroundColor || "#FFFFFF",
                fontFamily: ({
                  "Inter": "var(--font-inter)",
                  "Source Sans Pro": "var(--font-source-sans)",
                  "Montserrat": "var(--font-montserrat)",
                  "Open Sans": "var(--font-open-sans)",
                  "Lato": "var(--font-lato)",
                  "Geist": "var(--font-geist-sans)",
                }[bodyFont] || "sans-serif")
              }}
            >
              {backgroundUrl && (
                <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
                  <img src={backgroundUrl} alt="" className={`w-full h-full ${backgroundFit === "contain" ? "object-contain" : "object-cover"}`} style={{ filter: `blur(${backgroundBlur}px)` }} />
                  <div className="absolute inset-0" style={{ backgroundColor: backgroundColor || "#FFFFFF", opacity: backgroundOpacity / 100 }} />
                </div>
              )}
              
              <div className="relative z-10 text-center space-y-4">
                {logoUrl && (
                  <div className="flex justify-center mb-4">
                    <div className={`h-16 w-16 bg-white shadow-sm overflow-hidden flex items-center justify-center border ${logoRounded ? "rounded-full" : "rounded-lg p-1"}`}>
                      <img src={logoUrl} alt="Logo" className={`h-full w-full ${logoRounded ? "object-cover" : "object-contain"}`} />
                    </div>
                  </div>
                )}
                
                <h3 
                  className="text-2xl font-medium tracking-tight transition-colors duration-500"
                  style={{ 
                    color: accentColor || primaryColor || "inherit",
                    fontFamily: ({
                      "Playfair Display": "var(--font-playfair)",
                      "Cormorant Garamond": "var(--font-cormorant)",
                      "Sacramento": "var(--font-sacramento)",
                      "Alex Brush": "var(--font-alex-brush)",
                      "Cinzel": "var(--font-cinzel)",
                      "Lora": "var(--font-lora)",
                    }[headingFont] || "serif")
                  }}
                >
                  {headingText || "The Big Day"}
                </h3>
                
                <p 
                  className="text-sm max-w-[200px] mx-auto opacity-80"
                  style={{ color: accentColor || primaryColor || "inherit" }}
                >
                  {subheadingText || "Capturing every beautiful moment together."}
                </p>
                
                <div className="pt-2">
                  <div 
                    className="inline-block rounded-full px-6 py-2 text-xs font-medium shadow-md"
                    style={{ 
                      backgroundColor: accentColor || "#000000",
                      color: primaryColor || "#FFFFFF"
                    }}
                  >
                    Sample Button
                  </div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-3">
        <Button type="submit" disabled={loading || isUploadingLogo || isUploadingBackground}>
          {loading
            ? mode === "create"
              ? "Creating..."
              : "Saving..."
            : mode === "create"
            ? "Create Event"
            : "Save Changes"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => router.back()}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
