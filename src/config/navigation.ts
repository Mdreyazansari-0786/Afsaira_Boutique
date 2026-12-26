export type NavLink = { label: string; href: string };

export const mainNav: NavLink[] = [
  { label: "Home", href: "/" },
  { label: "Collections", href: "/#collections" },
  { label: "Custom Stitching", href: "/custom-stitching" },
  { label: "Design Gallery", href: "/gallery" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export const exploreNav: NavLink[] = [
  { label: "Women's Collection", href: "/collections/women" },
  { label: "Girls' Collection", href: "/collections/girls" },
  { label: "Custom Stitching", href: "/custom-stitching" },
  { label: "Design Gallery", href: "/gallery" },
  { label: "About AFSAIRA", href: "/about" },
  { label: "Your Account", href: "/account" },
  { label: "Track an Order", href: "/track-order" },
];

export const policyNav: NavLink[] = [
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Terms and Conditions", href: "/terms" },
  { label: "Shipping and Delivery", href: "/shipping" },
  { label: "Cancellation and Refunds", href: "/refunds" },
];
