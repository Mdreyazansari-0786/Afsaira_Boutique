import borderRed from "@/assets/photos/border-red.webp";
import embroidery from "@/assets/photos/embroidery.webp";
import fabricStack from "@/assets/photos/fabric-stack.webp";
import fabricWall from "@/assets/photos/fabric-wall.webp";
import machine from "@/assets/photos/machine.webp";
import measuring from "@/assets/photos/measuring.webp";
import parcel from "@/assets/photos/parcel.webp";
import silkPaisley from "@/assets/photos/silk-paisley.webp";
import tapeHands from "@/assets/photos/tape-hands.webp";
import type { StackPhoto } from "@/components/three-d/photo-stack";
import type { Step } from "@/lib/admin/workflow";
import { stagePhotos } from "./account";

/** Photographs for the admin pages. Only staff see these. */
export const stepPhotos: Record<Step, StackPhoto> = {
  new: { image: fabricWall },
  review: { image: silkPaisley },
  info: { image: measuring, position: "50% 40%" },
  approval: { image: fabricStack },
  advance: { image: tapeHands },
  production: { image: machine },
  quality: stagePhotos["quality-check"],
  balance: { image: embroidery },
  dispatch: { image: borderRed },
  way: { image: parcel },
  delivered: stagePhotos.delivered,
};

export const overviewPhotos: StackPhoto[] = [{ image: embroidery }, { image: machine }, { image: silkPaisley }];
