import cutting from "@/assets/photos/cutting.webp";
import dressForm from "@/assets/photos/dress-form.webp";
import embroidery from "@/assets/photos/embroidery.webp";
import fabricStack from "@/assets/photos/fabric-stack.webp";
import fabricWall from "@/assets/photos/fabric-wall.webp";
import machine from "@/assets/photos/machine.webp";
import measuring from "@/assets/photos/measuring.webp";
import parcel from "@/assets/photos/parcel.webp";
import silkPaisley from "@/assets/photos/silk-paisley.webp";
import tapeHands from "@/assets/photos/tape-hands.webp";
import type { StackPhoto } from "@/components/three-d/photo-stack";

/** Photographs for the admin pages. Only staff see these. */
export const taskPhotos = {
  fresh: { image: fabricWall },
  changes: { image: silkPaisley },
  visits: { image: measuring, position: "50% 40%" },
  waiting: { image: fabricStack },
  advance: { image: tapeHands },
  late: { image: cutting, position: "50% 60%" },
  making: { image: machine },
  ready: { image: dressForm },
  unpaid: { image: parcel },
  unsent: { image: embroidery },
} satisfies Record<string, StackPhoto>;

export const overviewPhotos: StackPhoto[] = [{ image: embroidery }, { image: machine }, { image: silkPaisley }];
