/** Public address used in shared links, printed QR codes, and page metadata. */
export const SITE_URL = "https://qrphoto.laskocreative.com";

export function getEventUrl(eventId: string) {
  return `${SITE_URL}/e/${encodeURIComponent(eventId)}`;
}
