import type { StaticImageData } from "next/image";
import bandGirls from "@/assets/silk/band-girls.webp";
import bandWomen from "@/assets/silk/band-women.webp";
import bridal from "@/assets/silk/bridal.webp";
import ethnic from "@/assets/silk/ethnic.webp";
import festive from "@/assets/silk/festive.webp";
import girls from "@/assets/silk/girls.webp";
import rose from "@/assets/silk/study-rose.webp";
import type { GarmentId } from "./garments";

export type CollectionSection = {
  /** Used in links, e.g. /collections/women#festive */
  id: string;
  title: string;
  text: string;
  image: StaticImageData;
  alt: string;
  garments: GarmentId[];
};

export type Collection = {
  title: string;
  description: string;
  lead: string;
  band: StaticImageData;
  sections: CollectionSection[];
  note?: { title: string; text: string };
};

export const womenCollection: Collection = {
  title: "Women's Collection",
  description:
    "Ethnic, festive and bridal wear for women: kurtis, suits, palazzos, lehengas, blouses and gowns, made to your measurements.",
  lead: "Ethnic, festive and bridal wear, each piece cut to your own measurements.",
  band: bandWomen,
  sections: [
    {
      id: "ethnic",
      title: "Women's Ethnic Wear",
      text: "Shapes for work, visits and long days, in the fabric and length you choose.",
      image: ethnic,
      alt: "Champagne silk with burgundy embroidery",
      garments: ["kurti", "suit", "salwar-suit", "palazzo"],
    },
    {
      id: "festive",
      title: "Festive Collection",
      text: "Colour and embroidery for the days you dress up. Bring a picture and we will work from it.",
      image: festive,
      alt: "Burgundy silk with a gold embroidered hem",
      garments: ["lehenga", "suit", "salwar-suit", "gown"],
    },
    {
      id: "bridal",
      title: "Bridal & Occasion Wear",
      text: "For the wedding and every day around it. Tell us your date first, so we can plan the work backwards from it.",
      image: bridal,
      alt: "Deep red silk falling in heavy folds with a gold border",
      garments: ["lehenga", "blouse", "gown"],
    },
  ],
};

export const girlsCollection: Collection = {
  title: "Girls' Collection",
  description: "Festive and everyday outfits for girls, stitched to her own measurements.",
  lead: "Festive and everyday outfits, stitched to her own measurements.",
  band: bandGirls,
  sections: [
    {
      id: "festive",
      title: "For celebrations",
      text: "Smaller versions of the grown-up favourites, cut so she can sit, run and dance.",
      image: rose,
      alt: "Rose silk with pale gold thread",
      garments: ["lehenga", "salwar-suit", "gown"],
    },
    {
      id: "everyday",
      title: "For every day",
      text: "Simple shapes in the fabric you choose.",
      image: girls,
      alt: "Rose silk in soft folds with pale gold embroidery",
      garments: ["kurti", "suit", "palazzo"],
    },
  ],
  note: {
    title: "Measurements for children",
    text: "A parent or guardian gives a girl's measurements and approves the order. We do not need a photograph of her to make an outfit.",
  },
};
