import type { StaticImageData } from "next/image";
import bandhaniMagenta from "@/assets/photos/bandhani-magenta.webp";
import bandhaniPink from "@/assets/photos/bandhani-pink.webp";
import dupattaBurgundy from "@/assets/photos/dupatta-burgundy.webp";
import fabricStack from "@/assets/photos/fabric-stack.webp";
import kurtiCourtyard from "@/assets/photos/kurti-courtyard.webp";
import lehengaGold from "@/assets/photos/lehenga-gold.webp";
import lehengaTwirl from "@/assets/photos/lehenga-twirl.webp";
import type { GarmentId } from "./garments";

export type CollectionSection = {
  /** Used in links, e.g. /collections/women#festive */
  id: string;
  title: string;
  text: string;
  image: StaticImageData;
  alt: string;
  /** Part of the picture to keep in view when cropped, e.g. "50% 20%". */
  position?: string;
  garments: GarmentId[];
};

export type Collection = {
  title: string;
  description: string;
  lead: string;
  band: StaticImageData;
  /** Show line drawings of the garments. Used for girls, whose pictures we do not show. */
  drawings?: boolean;
  bandPosition?: string;
  sections: CollectionSection[];
  note?: { title: string; text: string };
};

export const womenCollection: Collection = {
  title: "Women’s Collection",
  description:
    "Ethnic, festive and bridal wear for women: kurtis, suits, palazzos, lehengas, blouses and gowns, made to your measurements.",
  lead: "Ethnic, festive and bridal wear, each piece cut to your own measurements.",
  band: dupattaBurgundy,
  bandPosition: "50% 24%",
  sections: [
    {
      id: "ethnic",
      title: "Women’s Ethnic Wear",
      text: "Shapes for work, visits and long days, in the fabric and length you choose.",
      image: kurtiCourtyard,
      alt: "Woman in a long pale green kurti and white trousers in a courtyard",
      position: "50% 60%",
      garments: ["kurti", "suit", "salwar-suit", "palazzo"],
    },
    {
      id: "festive",
      title: "Festive Collection",
      text: "Colour and embroidery for the days you dress up. Bring a picture and we will work from it.",
      image: lehengaTwirl,
      alt: "Woman turning in a red and gold lehenga on a tree-lined path",
      position: "50% 75%",
      garments: ["lehenga", "suit", "salwar-suit", "gown"],
    },
    {
      id: "bridal",
      title: "Bridal & Occasion Wear",
      text: "For the wedding and every day around it. Tell us your date first, so we can plan the work backwards from it.",
      image: lehengaGold,
      alt: "Bride in a gold and red embroidered lehenga with a long veil",
      position: "50% 0%",
      garments: ["lehenga", "blouse", "gown"],
    },
  ],
};

export const girlsCollection: Collection = {
  title: "Girls’ Collection",
  description: "Festive and everyday outfits for girls, stitched to her own measurements.",
  lead: "Festive and everyday outfits, stitched to her own measurements.",
  band: bandhaniPink,
  drawings: true,
  sections: [
    {
      id: "festive",
      title: "For celebrations",
      text: "Smaller versions of the grown-up favourites, cut so she can sit, run and dance.",
      image: bandhaniMagenta,
      alt: "Magenta bandhani fabric with small gold motifs",
      garments: ["lehenga", "salwar-suit", "gown"],
    },
    {
      id: "everyday",
      title: "For every day",
      text: "Simple shapes in the fabric you choose.",
      image: fabricStack,
      alt: "Stack of folded printed fabrics",
      garments: ["kurti", "suit", "palazzo"],
    },
  ],
  note: {
    title: "Measurements for children",
    text: "A parent or guardian gives a girl's measurements and approves the order. We do not need a photograph of her to make an outfit.",
  },
};
