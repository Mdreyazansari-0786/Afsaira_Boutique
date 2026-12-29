import bandhaniMagenta from "@/assets/photos/bandhani-magenta.webp";
import borderRed from "@/assets/photos/border-red.webp";
import kurtaBlack from "@/assets/photos/kurta-black.webp";
import kurtaPink from "@/assets/photos/kurta-pink.webp";
import lehengaBlush from "@/assets/photos/lehenga-blush.webp";
import lehengaGrey from "@/assets/photos/lehenga-grey.webp";
import lehengaRed from "@/assets/photos/lehenga-red.webp";
import kurtiSage from "@/assets/photos/kurti-sage.webp";
import palazzoCream from "@/assets/photos/palazzo-cream.webp";
import silkPaisley from "@/assets/photos/silk-paisley.webp";
import suitBlue from "@/assets/photos/suit-blue.webp";
import suitBlueCotton from "@/assets/photos/suit-blue-cotton.webp";
import tulleEmbroidered from "@/assets/photos/tulle-embroidered.webp";
import veilRed from "@/assets/photos/veil-red.webp";
import type { GalleryCategory } from "@/shared/content/gallery-occasions";

/** A picture from this folder, or one uploaded under /admin. */
export type Photograph = { src: string; width: number; height: number; blurDataURL?: string };

export type GalleryItem = {
  id: string;
  image: Photograph;
  caption: string;
  occasion: GalleryCategory;
  /** Set to false once this is a photograph of real AFSAIRA work. */
  placeholder: boolean;
};

/** Shown while AFSAIRA has published no pictures of its own. */
export const galleryItems: GalleryItem[] = [
  { id: "kurta-pink", image: kurtaPink, caption: "Pink kurta with cutwork sleeves", occasion: "Kurtis", placeholder: true },
  { id: "lehenga-red", image: lehengaRed, caption: "Red lehenga with all-over embroidery", occasion: "Bridal", placeholder: true },
  { id: "lehenga-blush", image: lehengaBlush, caption: "Blush lehenga with a sheer dupatta", occasion: "Lehenga", placeholder: true },
  { id: "border-red", image: borderRed, caption: "Red border with silver thread", occasion: "Festive", placeholder: true },
  { id: "suit-blue-cotton", image: suitBlueCotton, caption: "Blue printed cotton suit", occasion: "Suits", placeholder: true },
  { id: "suit-blue", image: suitBlue, caption: "Sky blue embroidered suit", occasion: "Suits", placeholder: true },
  { id: "palazzo-cream", image: palazzoCream, caption: "Cream palazzos with an embroidered hem", occasion: "Palazzo", placeholder: true },
  { id: "kurti-sage", image: kurtiSage, caption: "Pale green embroidered kurti", occasion: "Kurtis", placeholder: true },
  { id: "veil-red", image: veilRed, caption: "Red dupatta with a scalloped edge", occasion: "Bridal", placeholder: true },
  { id: "kurta-black", image: kurtaBlack, caption: "Black kurta with a printed dupatta", occasion: "Suits", placeholder: true },
  { id: "lehenga-grey", image: lehengaGrey, caption: "Grey lehenga with an off-shoulder blouse", occasion: "Lehenga", placeholder: true },
  { id: "bandhani-magenta", image: bandhaniMagenta, caption: "Magenta bandhani fabric", occasion: "Girls", placeholder: true },
  { id: "silk-paisley", image: silkPaisley, caption: "Red silk with woven paisleys", occasion: "Festive", placeholder: true },
  { id: "tulle-embroidered", image: tulleEmbroidered, caption: "Embroidered tulle", occasion: "Girls", placeholder: true },
];
