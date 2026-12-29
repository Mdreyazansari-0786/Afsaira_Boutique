// Made by `npm run share` in the backend. Change it there: src/shared/site.ts
/**
 * Business details. Fill a value in here and it appears everywhere on the
 * site; while it is null, the site shows "To be added" instead.
 */
type Maybe = string | null;

export const site = {
  name: "AFSAIRA",
  fullName: "AFSAIRA Boutique & Fashion Designer",
  /** The title in the browser tab. */
  title: "AFSAIRA | Boutique & Fashion Designer",
  tagline: "Dress, Style, Shine",
  description:
    "Designer kurtis, suits, lehengas, festive and bridal wear for women and girls. Ready to wear, or stitched for you by appointment.",
  /** The website customers see. The backend knows it as FRONTEND_URL. */
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? process.env.FRONTEND_URL ?? "http://localhost:3000").replace(/\/+$/, ""),
  people: [
    { name: "Naseem Ansari", role: "Designer" },
    { name: "Roshni", role: "Owner" },
  ],
  contact: {
    /** With country code, e.g. "+91 98765 43210" */
    phone: null as Maybe,
    /** With country code, e.g. "+91 98765 43210" */
    whatsapp: null as Maybe,
    email: null as Maybe,
    address: null as Maybe,
    hours: null as Maybe,
  },
  social: {
    /** Full link, e.g. "https://www.instagram.com/..." */
    instagram: null as Maybe,
  },
} as const;
