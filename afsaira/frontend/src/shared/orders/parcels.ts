// Made by `npm run share` in the backend. Change it there: src/shared/orders/parcels.ts
/**
 * What Shiprocket's shipment status numbers mean to us. From
 * https://apidocs.shiprocket.in/guides/tracking-statuses/. Any number that is
 * not listed changes nothing: it is new, or happens inside a warehouse.
 */
type Meaning = { label: string; moves?: "sent" | "delivered"; problem?: true; ended?: true };

export const parcelStatuses: Record<number, Meaning> = {
  1: { label: "Courier booked" }, 3: { label: "Pickup asked for" }, 4: { label: "Pickup asked for" }, 27: { label: "Pickup booked" }, 52: { label: "Courier booked" },
  13: { label: "Pickup could not be arranged", problem: true }, 15: { label: "Pickup moved to another day" }, 19: { label: "Coming to collect it" }, 20: { label: "Pickup failed", problem: true },
  6: { label: "On its way", moves: "sent" }, 42: { label: "Collected by the courier", moves: "sent" }, 18: { label: "On its way", moves: "sent" },
  38: { label: "Near its destination", moves: "sent" }, 17: { label: "Out for delivery", moves: "sent" }, 22: { label: "Delayed", moves: "sent" }, 39: { label: "Sent the wrong way", moves: "sent", problem: true },
  7: { label: "Delivered", moves: "delivered", ended: true },
  21: { label: "Could not be delivered yet", moves: "sent", problem: true }, 77: { label: "Could not be delivered yet", moves: "sent", problem: true },
  76: { label: "Cannot be found", moves: "sent", problem: true }, 12: { label: "Lost", moves: "sent", problem: true, ended: true },
  24: { label: "Destroyed", moves: "sent", problem: true, ended: true }, 25: { label: "Damaged", moves: "sent", problem: true, ended: true }, 44: { label: "Destroyed", moves: "sent", problem: true, ended: true },
  74: { label: "Coming back to AFSAIRA", moves: "sent", problem: true }, 9: { label: "Coming back to AFSAIRA", moves: "sent", problem: true }, 46: { label: "Coming back to AFSAIRA", moves: "sent", problem: true },
  40: { label: "Coming back to AFSAIRA", moves: "sent", problem: true }, 41: { label: "Coming back to AFSAIRA", moves: "sent", problem: true }, 78: { label: "Coming back to AFSAIRA", moves: "sent", problem: true },
  10: { label: "Back at AFSAIRA", moves: "sent", problem: true, ended: true }, 14: { label: "Back at AFSAIRA", moves: "sent", problem: true, ended: true },
  8: { label: "Cancelled by the courier", problem: true, ended: true }, 45: { label: "Cancelled by the courier", problem: true, ended: true },
};

/** Shiprocket's own public page for a parcel. */
export const trackingPage = (awb: string) => `https://shiprocket.co/tracking/${encodeURIComponent(awb)}`;
