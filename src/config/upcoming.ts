/**
 * Pages that are linked but not built yet. Each shows an honest "coming soon"
 * page. When a real page is added at the same address (for example
 * src/app/account/page.tsx) it takes over; then delete its entry here.
 */
export type UpcomingPage = { title: string; message: string; showContact?: boolean };

export const upcomingPages: Record<string, UpcomingPage> = {
  "custom-stitching": {
    title: "Custom Stitching",
    message:
      "Online booking opens soon. Until then, contact us directly to start an outfit.",
    showContact: true,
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
};
