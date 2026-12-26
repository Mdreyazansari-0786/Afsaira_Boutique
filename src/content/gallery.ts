import bandhaniMagenta from "@/assets/photos/bandhani-magenta.webp";
import borderRed from "@/assets/photos/border-red.webp";
import kurtaBlack from "@/assets/photos/kurta-black.webp";
import kurtaPink from "@/assets/photos/kurta-pink.webp";
import lehengaBlush from "@/assets/photos/lehenga-blush.webp";
import lehengaGrey from "@/assets/photos/lehenga-grey.webp";
import lehengaRed from "@/assets/photos/lehenga-red.webp";
import silkPaisley from "@/assets/photos/silk-paisley.webp";
import suitBlue from "@/assets/photos/suit-blue.webp";
import suitBlueCotton from "@/assets/photos/suit-blue-cotton.webp";
import tulleEmbroidered from "@/assets/photos/tulle-embroidered.webp";
import veilRed from "@/assets/photos/veil-red.webp";
import type { Occasion } from "./gallery-occasions";

/** A picture from this folder, or one uploaded under /admin. */
export type Photograph = { src: string; width: number; height: number; blurDataURL?: string };

export type GalleryItem = {
  id: string;
  image: Photograph;
  caption: string;
  occasion: Occasion;
  /** Set to false once this is a photograph of real AFSAIRA work. */
  placeholder: boolean;
};

/** The first five also appear on the homepage. */
export const galleryItems: GalleryItem[] = [
  { id: "kurta-pink", image: kurtaPink, caption: "Pink kurta with cutwork sleeves", occasion: "Everyday", placeholder: true },
  { id: "lehenga-red", image: lehengaRed, caption: "Red lehenga with all-over embroidery", occasion: "Bridal", placeholder: true },
  { id: "lehenga-blush", image: lehengaBlush, caption: "Blush lehenga with a sheer dupatta", occasion: "Festive", placeholder: true },
  { id: "border-red", image: borderRed, caption: "Red border with silver thread", occasion: "Festive", placeholder: true },
  { id: "suit-blue-cotton", image: suitBlueCotton, caption: "Blue printed cotton suit", occasion: "Everyday", placeholder: true },
  { id: "suit-blue", image: suitBlue, caption: "Sky blue embroidered suit", occasion: "Festive", placeholder: true },
  { id: "veil-red", image: veilRed, caption: "Red dupatta with a scalloped edge", occasion: "Bridal", placeholder: true },
  { id: "kurta-black", image: kurtaBlack, caption: "Black kurta with a printed dupatta", occasion: "Everyday", placeholder: true },
  { id: "lehenga-grey", image: lehengaGrey, caption: "Grey lehenga with an off-shoulder blouse", occasion: "Festive", placeholder: true },
  { id: "bandhani-magenta", image: bandhaniMagenta, caption: "Magenta bandhani fabric", occasion: "Girls", placeholder: true },
  { id: "silk-paisley", image: silkPaisley, caption: "Red silk with woven paisleys", occasion: "Festive", placeholder: true },
  { id: "tulle-embroidered", image: tulleEmbroidered, caption: "Embroidered tulle", occasion: "Girls", placeholder: true },
];
