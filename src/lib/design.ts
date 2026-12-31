import { z } from "zod";
export const occasions = [
  "Wedding",
  "Birthday",
  "Graduation",
  "Baby shower",
  "Bridal shower",
  "Company event",
  "Reunion",
  "Celebration of life",
  "Holiday party",
  "Bar or bat mitzvah",
  "Other",
];
export const designs = [
  ["Olive grove", "f3f1e5", "304837", "Playfair Display", "playfair"],
  ["Rosewater", "fee5e3", "67243b", "Cormorant Garamond", "cormorant"],
  ["After hours", "25193b", "ffce90", "Montserrat", "montserrat"],
  ["Confetti", "ffef99", "7a2446", "Lato", "lato"],
  ["Honor roll", "152947", "f4da9a", "Cinzel", "cinzel"],
  ["Varsity", "842039", "fff5df", "Montserrat", "montserrat"],
  ["Cloud nine", "daeefa", "205464", "Lora", "lora"],
  ["Lilac mist", "efe3ff", "592971", "Playfair Display", "playfair"],
  ["Peach bellini", "ffdcc3", "703218", "Alex Brush", "alex-brush"],
  ["Garden tea", "e4f4da", "3e5124", "Lora", "lora"],
  ["Blueprint", "103c75", "f1fbff", "Inter", "inter"],
  ["Monochrome", "1e2228", "ffffff", "Geist", "geist-sans"],
  ["Postcard", "f1e0c1", "66351e", "Sacramento", "sacramento"],
  ["Sunset", "a43724", "fff0cb", "Lato", "lato"],
  ["Still water", "e0ede9", "29474c", "Cormorant Garamond", "cormorant"],
  ["Ivory", "fffaf1", "413e38", "Cinzel", "cinzel"],
  ["Evergreen", "073e36", "ffebc0", "Playfair Display", "playfair"],
  ["Cranberry", "690e27", "fff0ed", "Lora", "lora"],
  ["Starlight", "212062", "dedfff", "Montserrat", "montserrat"],
  ["Sea glass", "cbf6ee", "134746", "Open Sans", "open-sans"],
] as const;
export const key = "qrphoto:draft:v1";
const schema = z.object({
  name: z.string().max(80),
  date: z.string().regex(/^(\d{4}-\d\d-\d\d)?$/),
  welcome: z.string().max(140),
  occasion: z.string(),
  design: z
    .number()
    .int()
    .min(0)
    .max(designs.length - 1),
  gallery: z.boolean(),
  saved: z.number(),
});
export type Draft = z.infer<typeof schema>;
export function readDraft() {
  try {
    const d = schema.parse(JSON.parse(localStorage.getItem(key) || "null"));
    if (Date.now() - d.saved < 7 * 86400000) return d;
    localStorage.removeItem(key);
  } catch {}
  return null;
}
export function themeFor(d: Draft) {
  const [, bg, ink, font] = designs[d.design];
  return {
    heading_text: d.name.trim(),
    subheading_text: [
      d.date &&
        new Date(d.date + "T12:00:00").toLocaleDateString("en-US", {
          dateStyle: "long",
        }),
      d.welcome.trim(),
    ]
      .filter(Boolean)
      .join(" · "),
    heading_font: font,
    body_font: "Inter",
    background_color: "#" + bg,
    primary_color: "#" + bg,
    accent_color: "#" + ink,
  };
}
