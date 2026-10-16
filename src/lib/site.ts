/** Public address used in shared links, printed QR codes, and page metadata. */
export const SITE_URL = "https://qrphoto.laskocreative.com";

export const CONTACT_EMAIL = "chris@laskocreative.com";
export const CONTACT_URL = `mailto:${CONTACT_EMAIL}?${new URLSearchParams({
  subject: "Let's discuss my event with QRPhoto",
  body: "Hi Chris,\n\nI’d like to discuss using QRPhoto for my event.\n\nEvent type:\nEvent date:\nApproximate guest count:\nQuestions or ideas:\n\nThank you!",
}).toString().replace(/\+/g, "%20")}`;

export function getEventUrl(eventId: string) {
  return `${SITE_URL}/e/${encodeURIComponent(eventId)}`;
}
