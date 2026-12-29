import cutting from "@/assets/photos/cutting.webp";
import dressForm from "@/assets/photos/dress-form.webp";
import embroidery from "@/assets/photos/embroidery.webp";
import fabricStack from "@/assets/photos/fabric-stack.webp";
import fabricWall from "@/assets/photos/fabric-wall.webp";
import silkPaisley from "@/assets/photos/silk-paisley.webp";
import suitBlue from "@/assets/photos/suit-blue.webp";
import type { StackPhoto } from "@/components/three-d/photo-stack";
import type { VisitType } from "@/shared/booking/slots";

/** Wording and sample photographs for custom stitching. */
export const bookingPage = {
  title: "Custom Stitching",
  lead: "Meet us at the store or at home. We look at fabrics together, note everything down for you and send you a price before any work begins.",
  closed: "Online booking is not switched on yet. You can look through the form, but it cannot be sent. Please contact us directly for an appointment.",
  after: {
    title: "What happens next",
    steps: [
      { title: "We confirm", text: "We read your request and confirm the time, or propose another one.", photo: { image: fabricWall, position: "50% 30%" } },
      { title: "We meet", text: "You see fabrics and trims, and we settle the design together.", photo: { image: silkPaisley } },
      { title: "You decide", text: "You get a price and a date in writing. We start only when you say yes.", photo: { image: cutting, position: "50% 60%" } },
    ] satisfies { title: string; text: string; photo: StackPhoto }[],
  },
  ideas: { title: "The gallery", href: "/gallery", photo: { image: suitBlue, position: "50% 25%" } satisfies StackPhoto },
};

export const visitPhotos: Record<VisitType, StackPhoto> = {
  store: { image: fabricWall, position: "50% 40%" },
  home: { image: fabricStack },
};
export const asidePhotos: [StackPhoto, StackPhoto, StackPhoto] = [{ image: dressForm }, { image: embroidery }, { image: fabricStack }];
