import bandhaniPink from "@/assets/photos/bandhani-pink.webp";
import brideWindow from "@/assets/photos/bride-window.webp";
import dressForm from "@/assets/photos/dress-form.webp";
import fabricStack from "@/assets/photos/fabric-stack.webp";
import fabricWall from "@/assets/photos/fabric-wall.webp";
import kurtaPink from "@/assets/photos/kurta-pink.webp";
import kurtiCourtyard from "@/assets/photos/kurti-courtyard.webp";
import lehengaGrey from "@/assets/photos/lehenga-grey.webp";
import lehengaSeated from "@/assets/photos/lehenga-seated.webp";
import lehengaTwirl from "@/assets/photos/lehenga-twirl.webp";
import measuring from "@/assets/photos/measuring.webp";
import silkPaisley from "@/assets/photos/silk-paisley.webp";
import suitBlue from "@/assets/photos/suit-blue.webp";
import tapeHands from "@/assets/photos/tape-hands.webp";
import type { StackPhoto } from "@/components/three-d/photo-stack";
import type { fabrics, methods, occasions } from "@/lib/enquiry/options";

/** Wording and sample photographs for the custom stitching form. */
export const stitchingPage = {
  title: "Custom stitching",
  lead: "Nine short steps. You get a price first, and nothing is cut until you approve it.",
  closed:
    "Online booking is not switched on yet. You can look through the form, but it cannot be sent. Please contact us directly to start an outfit.",
  ideas: { title: "Design gallery", href: "/gallery", photo: { image: suitBlue, position: "50% 25%" } satisfies StackPhoto },
  afterTitle: "What happens next",
  afterPhotos: [{ image: fabricWall, position: "50% 30%" }, { image: measuring, position: "50% 40%" }, { image: tapeHands }] satisfies StackPhoto[],
  afterWords: ["First", "Then", "Last"],
  after: [
    "We read your enquiry and contact you on your mobile if anything is unclear.",
    "We send a quotation with the design, the price and the expected date.",
    "You approve it, or ask for changes. Only then do we begin.",
  ],
};

export const boardStart: [StackPhoto, StackPhoto, StackPhoto] = [
  { image: dressForm },
  { image: fabricStack },
  { image: bandhaniPink },
];

export const fabricPhotos: Record<keyof typeof fabrics, StackPhoto> = {
  own: { image: fabricStack },
  arrange: { image: fabricWall },
  consult: { image: silkPaisley },
};

export const occasionPhotos: Record<keyof typeof occasions, StackPhoto> = {
  daily: { image: kurtiCourtyard, position: "50% 45%" },
  office: { image: kurtaPink, position: "50% 25%" },
  festive: { image: suitBlue, position: "50% 25%" },
  wedding: { image: lehengaTwirl, position: "50% 75%" },
  bridal: { image: brideWindow, position: "75% 50%" },
  party: { image: lehengaGrey, position: "50% 30%" },
  other: { image: lehengaSeated, position: "50% 70%" },
};

export const methodPhotos: Record<keyof typeof methods, StackPhoto> = {
  online: { image: tapeHands },
  appointment: { image: measuring, position: "50% 40%" },
};
