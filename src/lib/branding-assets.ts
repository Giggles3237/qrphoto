// Only rewrite uploaded branding objects from the previous QRPhoto R2 endpoint.
const LEGACY_ORIGIN = "https://pub-5ca6e5e17c0e4d1998282a1f14811bac.r2.dev";
export const BRAND_ASSET_PREFIX = "brands/uploads/";
const NAME_PATTERN = /^[A-Za-z0-9_-]{21}\.(?:jpeg|png|webp|gif)$/;

export function isBrandAssetName(value: string): boolean {
  return NAME_PATTERN.test(value);
}

export function brandingAssetPath(name: string): string {
  return "/api/branding/" + name;
}

export function displayBrandAssetUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  const prefix = LEGACY_ORIGIN + "/" + BRAND_ASSET_PREFIX;
  if (value.startsWith(prefix)) {
    const name = value.slice(prefix.length);
    if (isBrandAssetName(name)) return brandingAssetPath(name);
  }
  return value;
}
