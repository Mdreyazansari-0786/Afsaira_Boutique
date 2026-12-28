import { categories } from "@/content/categories";

export type NavLink = { label: string; href: string };

/** Opens the booking form with the garment already chosen. */
export const stitchingLink = (garment: string, girl?: boolean) => `/custom-stitching?garment=${garment}${girl ? "&for=girl" : ""}`;

export const mainNav: NavLink[] = [
  { label: "Ready to Wear", href: "/shop" },
  { label: "New In", href: "/shop/new-arrivals" },
  { label: "Bridal", href: "/shop/bridal" },
  { label: "Custom Stitching", href: "/custom-stitching" },
  { label: "Gallery", href: "/gallery" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

/** The entry to mark for a page: the one that says the most about it. */
export const currentEntry = (pathname: string) =>
  mainNav.filter(({ href }) => pathname === href || pathname.startsWith(`${href}/`)).sort((a, b) => b.href.length - a.href.length)[0]?.href;

export const shopNav: NavLink[] = [
  { label: "Everything", href: "/shop" },
  ...(["new-arrivals", "kurtis", "salwar-suits", "lehenga", "bridal", "girls"] as const).map((id) => ({ label: categories[id].name, href: `/shop/${id}` })),
];

export const exploreNav: NavLink[] = [
  { label: "Custom Stitching", href: "/custom-stitching" },
  { label: "Gallery", href: "/gallery" },
  { label: "About AFSAIRA", href: "/about" },
  { label: "Contact", href: "/contact" },
  { label: "My Account", href: "/account" },
  { label: "Order Tracking", href: "/track-order" },
];

export const policyNav: NavLink[] = [
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Terms and Conditions", href: "/terms" },
  { label: "Shipping Policy", href: "/shipping" },
  { label: "Cancellation and Refund Policy", href: "/refunds" },
];
