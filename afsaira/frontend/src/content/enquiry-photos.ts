import brideWindow from "@/assets/photos/bride-window.webp";
import fabricStack from "@/assets/photos/fabric-stack.webp";
import fabricWall from "@/assets/photos/fabric-wall.webp";
import kurtaPink from "@/assets/photos/kurta-pink.webp";
import kurtiCourtyard from "@/assets/photos/kurti-courtyard.webp";
import lehengaGrey from "@/assets/photos/lehenga-grey.webp";
import lehengaSeated from "@/assets/photos/lehenga-seated.webp";
import lehengaTwirl from "@/assets/photos/lehenga-twirl.webp";
import silkPaisley from "@/assets/photos/silk-paisley.webp";
import suitBlue from "@/assets/photos/suit-blue.webp";
import type { StackPhoto } from "@/components/three-d/photo-stack";
import type { fabrics, occasions } from "@/shared/enquiry/options";
import { garmentPhotos } from "./garment-photos";

const fabricPhotos: Record<keyof typeof fabrics, StackPhoto> = { own: { image: fabricStack }, arrange: { image: fabricWall }, consult: { image: silkPaisley } };
const occasionPhotos: Record<keyof typeof occasions, StackPhoto> = {
  daily: { image: kurtiCourtyard, position: "50% 45%" },
  office: { image: kurtaPink, position: "50% 25%" },
  festive: { image: suitBlue, position: "50% 25%" },
  wedding: { image: lehengaTwirl, position: "50% 75%" },
  bridal: { image: brideWindow, position: "75% 50%" },
  party: { image: lehengaGrey, position: "50% 30%" },
  other: { image: lehengaSeated, position: "50% 70%" },
};

const pick = <T extends object>(set: T, key: unknown, or: keyof T) => set[typeof key === "string" && Object.hasOwn(set, key) ? (key as keyof T) : or] as StackPhoto;

/** Three sample photographs that suit what somebody asked for. */
export const photosFor = (choices: { garment: string; fabric?: string | null; occasion?: string | null }): StackPhoto[] =>
  [pick(garmentPhotos, choices.garment, "other"), pick(fabricPhotos, choices.fabric, "consult"), pick(occasionPhotos, choices.occasion, "other")].map((photo) => ({ ...photo, alt: "" }));
