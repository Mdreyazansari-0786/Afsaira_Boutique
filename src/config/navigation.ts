export type NavLink = { label: string; href: string };

/** Opens the stitching form with the garment already chosen. */
export const stitchingLink = (garment: string, girl?: boolean) => `/custom-stitching?garment=${garment}${girl ? "&for=girl" : ""}`;

export const mainNav: NavLink[] = [
  { label: "Home", href: "/" },
  { label: "Collections", href: "/collections" },
  { label: "Custom Stitching", href: "/custom-stitching" },
  { label: "Design Gallery", href: "/gallery" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export const exploreNav: NavLink[] = [
  { label: "Women’s Collection", href: "/collections/women" },
  { label: "Girls’ Collection", href: "/collections/girls" },
  { label: "Custom Stitching", href: "/custom-stitching" },
  { label: "Design Gallery", href: "/gallery" },
  { label: "About AFSAIRA", href: "/about" },
  { label: "My Account", href: "/account" },
  { label: "Order Tracking", href: "/track-order" },
];

export const policyNav: NavLink[] = [
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Terms and Conditions", href: "/terms" },
  { label: "Shipping Policy", href: "/shipping" },
  { label: "Cancellation and Refund Policy", href: "/refunds" },
];
