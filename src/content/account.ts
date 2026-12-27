import borderRed from "@/assets/photos/border-red.webp";
import cutting from "@/assets/photos/cutting.webp";
import dressForm from "@/assets/photos/dress-form.webp";
import embroidery from "@/assets/photos/embroidery.webp";
import fabricStack from "@/assets/photos/fabric-stack.webp";
import lehengaGrey from "@/assets/photos/lehenga-grey.webp";
import lehengaTwirl from "@/assets/photos/lehenga-twirl.webp";
import machine from "@/assets/photos/machine.webp";
import measuring from "@/assets/photos/measuring.webp";
import parcel from "@/assets/photos/parcel.webp";
import silkPaisley from "@/assets/photos/silk-paisley.webp";
import suitBlue from "@/assets/photos/suit-blue.webp";
import tapeHands from "@/assets/photos/tape-hands.webp";
import veilRed from "@/assets/photos/veil-red.webp";
import type { StackPhoto } from "@/components/three-d/photo-stack";
import type { OrderStage } from "@/lib/orders/stages";

/** Wording and sample photographs for sign-in, accounts and tracking. */
export const accountText = {
  closedTitle: "Accounts are not open yet",
  closed: "When they open, you can sign in here to see your enquiries, answer quotations and follow your orders.",
  trackClosedTitle: "Tracking is not open yet",
  trackClosed: "If you have a question about an enquiry or an order, please contact us.",
};

export const signInPhotos: [StackPhoto, StackPhoto] = [{ image: lehengaGrey, position: "50% 30%" }, { image: embroidery }];
/** For an account without enquiries. */
export const beginPhotos: StackPhoto[] = [{ image: lehengaGrey, position: "50% 30%" }, { image: embroidery }, { image: silkPaisley }];
export const registerPhotos: [StackPhoto, StackPhoto] = [
  { image: suitBlue, position: "50% 25%" },
  { image: tapeHands },
];
export const resetPhotos: [StackPhoto, StackPhoto] = [{ image: veilRed, position: "50% 40%" }, { image: machine }];
/** For an account without measurements. */
export const measurementPhotos: StackPhoto[] = [{ image: tapeHands }, { image: dressForm }, { image: cutting, position: "50% 60%" }];
export const appointmentPhotos: StackPhoto[] = [{ image: measuring, position: "50% 40%" }, { image: tapeHands }, { image: dressForm }];

export const stagePhotos: Record<OrderStage, StackPhoto> = {
  confirmed: { image: fabricStack },
  cutting: { image: cutting, position: "50% 60%" },
  stitching: { image: machine },
  finishing: { image: embroidery },
  "quality-check": { image: dressForm },
  ready: { image: borderRed },
  dispatched: { image: parcel },
  delivered: { image: lehengaTwirl, position: "50% 75%" },
};
