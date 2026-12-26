/**
 * Pages that are linked but not built yet. Each shows an honest "coming soon"
 * page. When a real page is added at the same address (for example
 * src/app/about/page.tsx) it takes over; then delete its entry here.
 */
export type UpcomingPage = { title: string; message: string; showContact?: boolean };

export const upcomingPages: Record<string, UpcomingPage> = {
  "custom-stitching": {
    title: "Custom Stitching",
    message:
      "Online booking opens soon. Until then, contact us directly to start an outfit.",
    showContact: true,
  },
  contact: {
    title: "Contact",
    message: "Our contact page is being prepared. These are the ways to reach us.",
    showContact: true,
  },
  about: {
    title: "About AFSAIRA",
    message: "The story of AFSAIRA and the people behind it will be here soon.",
  },
  gallery: {
    title: "Design Gallery",
    message: "Photographs of finished AFSAIRA pieces will be here soon.",
  },
  "collections/women": {
    title: "Women's Collection",
    message: "Ethnic, festive and bridal wear for women will be shown here soon.",
  },
  "collections/girls": {
    title: "Girls' Collection",
    message: "Festive and everyday outfits for girls will be shown here soon.",
  },
  account: {
    title: "Your Account",
    message:
      "Customer accounts are not open yet. When they are, you will be able to sign in here to see your enquiries and approve quotations.",
  },
  "track-order": {
    title: "Track an Order",
    message:
      "Order tracking is not open yet. If you have a question about an order, please contact us.",
    showContact: true,
  },
  privacy: {
    title: "Privacy Policy",
    message: "This policy is being written and will be published before online booking opens.",
  },
  terms: {
    title: "Terms and Conditions",
    message: "These terms are being written and will be published before online booking opens.",
  },
  shipping: {
    title: "Shipping and Delivery Policy",
    message: "This policy is being written and will be published before online booking opens.",
  },
  refunds: {
    title: "Cancellation and Refund Policy",
    message: "This policy is being written and will be published before online booking opens.",
  },
};
