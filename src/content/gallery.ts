import type { StaticImageData } from "next/image";
import bridal from "@/assets/silk/study-bridal.webp";
import burgundy from "@/assets/silk/study-burgundy.webp";
import champagne from "@/assets/silk/study-champagne.webp";
import espresso from "@/assets/silk/study-espresso.webp";
import goldFall from "@/assets/silk/study-gold-fall.webp";
import hem from "@/assets/silk/study-hem.webp";
import ivoryFall from "@/assets/silk/study-ivory-fall.webp";
import ivory from "@/assets/silk/study-ivory.webp";
import rose from "@/assets/silk/study-rose.webp";
import wine from "@/assets/silk/study-wine.webp";

export const occasions = ["Everyday", "Festive", "Bridal", "Girls"] as const;
export type Occasion = (typeof occasions)[number];

export type GalleryItem = {
  id: string;
  image: StaticImageData;
  caption: string;
  occasion: Occasion;
  /** Set to false once this is a photograph of real AFSAIRA work. */
  placeholder: boolean;
};

/** The first five also appear on the homepage. */
export const galleryItems: GalleryItem[] = [
  { id: "ivory", image: ivory, caption: "Ivory with gold thread", occasion: "Festive", placeholder: true },
  { id: "burgundy", image: burgundy, caption: "Burgundy with a vine border", occasion: "Festive", placeholder: true },
  { id: "champagne", image: champagne, caption: "Champagne with burgundy thread", occasion: "Everyday", placeholder: true },
  { id: "espresso", image: espresso, caption: "Espresso with gold flowers", occasion: "Festive", placeholder: true },
  { id: "rose", image: rose, caption: "Rose with pale gold thread", occasion: "Girls", placeholder: true },
  { id: "hem", image: hem, caption: "Burgundy hem, close up", occasion: "Bridal", placeholder: true },
  { id: "ivory-fall", image: ivoryFall, caption: "Ivory with scattered flowers", occasion: "Everyday", placeholder: true },
  { id: "bridal", image: bridal, caption: "Deep red with a gold edge", occasion: "Bridal", placeholder: true },
  { id: "wine", image: wine, caption: "Wine with ivory flowers", occasion: "Festive", placeholder: true },
  { id: "gold-fall", image: goldFall, caption: "Champagne in soft folds", occasion: "Everyday", placeholder: true },
];
