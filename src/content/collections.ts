import bandhaniMagenta from "@/assets/photos/bandhani-magenta.webp";
import bandhaniPink from "@/assets/photos/bandhani-pink.webp";
import blouseGreen from "@/assets/photos/blouse-green.webp";
import borderRed from "@/assets/photos/border-red.webp";
import brideWindow from "@/assets/photos/bride-window.webp";
import embroidery from "@/assets/photos/embroidery.webp";
import fabricStack from "@/assets/photos/fabric-stack.webp";
import fabricWall from "@/assets/photos/fabric-wall.webp";
import heroLehenga from "@/assets/photos/hero-lehenga.webp";
import kurtaPink from "@/assets/photos/kurta-pink.webp";
import kurtiCourtyard from "@/assets/photos/kurti-courtyard.webp";
import lehengaGold from "@/assets/photos/lehenga-gold.webp";
import lehengaGrey from "@/assets/photos/lehenga-grey.webp";
import lehengaSeated from "@/assets/photos/lehenga-seated.webp";
import lehengaTwirl from "@/assets/photos/lehenga-twirl.webp";
import silkPaisley from "@/assets/photos/silk-paisley.webp";
import suitBlue from "@/assets/photos/suit-blue.webp";
import suitBlueCotton from "@/assets/photos/suit-blue-cotton.webp";
import tulleEmbroidered from "@/assets/photos/tulle-embroidered.webp";
import type { StackPhoto } from "@/components/three-d/photo-stack";
import { garmentPhotos } from "./garment-photos";
import type { GarmentId } from "./garments";

/** A caption is shown on the photograph, for example to name a fabric. */
type Picture = StackPhoto & { caption?: string };

export type CollectionSection = {
  /** Used in links, e.g. /collections/women#festive */
  id: string;
  title: string;
  text: string;
  /** "cards" shows a photograph for each garment, "list" their names beside one large photograph. */
  layout: "cards" | "list";
  tone?: "page" | "burgundy" | "espresso";
  /** The large photograph of the chapter. */
  feature: Picture;
  garments: GarmentId[];
  /** Photographs for the garments. In a list, a garment may go without. */
  photos: Partial<Record<GarmentId, Picture>>;
};

export type Collection = {
  title: string;
  /** Where it lives. */
  href: string;
  description: string;
  lead: string;
  /** The tall photograph at the top, and the small one in front of it. */
  photo: StackPhoto;
  detail: StackPhoto;
  /** For girls: the form opens with "A girl under 18" chosen. */
  girl?: boolean;
  sections: CollectionSection[];
  note?: { title: string; text: string };
};

export const womenCollection: Collection = {
  title: "Women’s Collection",
  href: "/collections/women",
  description:
    "Ethnic, festive and bridal wear for women: kurtis, suits, palazzos, lehengas, blouses and gowns, made to your measurements.",
  lead: "Ethnic, festive and bridal wear, each piece cut to your own measurements.",
  photo: { image: lehengaSeated, alt: "Woman seated in a wide red and pink lehenga in a dark green room", position: "46% 60%" },
  detail: { image: kurtaPink, alt: "Woman in a pink kurta with cutwork sleeves", position: "50% 25%" },
  sections: [
    {
      id: "ethnic",
      title: "Women’s Ethnic Wear",
      text: "Shapes for work, visits and long days, in the fabric and length you choose.",
      layout: "cards",
      feature: { image: kurtiCourtyard, alt: "Woman in a long pale green kurti and white trousers in a courtyard", position: "50% 60%" },
      garments: ["kurti", "suit", "salwar-suit", "palazzo"],
      photos: {
        kurti: garmentPhotos.kurti,
        suit: garmentPhotos.suit,
        "salwar-suit": { image: suitBlueCotton, alt: "Blue printed cotton suit with a matching dupatta", position: "50% 30%" },
        palazzo: garmentPhotos.palazzo,
      },
    },
    {
      id: "festive",
      title: "Festive Collection",
      text: "Colour and embroidery for the days you dress up. Bring a picture and we will work from it.",
      layout: "cards",
      tone: "burgundy",
      feature: { image: lehengaTwirl, alt: "Woman turning in a red and gold lehenga on a tree-lined path", position: "50% 75%" },
      garments: ["lehenga", "suit", "salwar-suit", "gown"],
      photos: {
        lehenga: { image: lehengaGrey, alt: "Grey lehenga with an off-shoulder blouse", position: "50% 40%" },
        suit: { image: suitBlue, alt: "Sky blue embroidered suit", position: "50% 30%" },
        "salwar-suit": garmentPhotos["salwar-suit"],
        gown: garmentPhotos.gown,
      },
    },
    {
      id: "bridal",
      title: "Bridal & Occasion Wear",
      text: "For the wedding and every day around it. Tell us your date first, so we can plan the work backwards from it.",
      layout: "list",
      tone: "espresso",
      feature: { image: heroLehenga, alt: "Bride in a red velvet blouse and lehenga with a gold dupatta", position: "50% 30%" },
      garments: ["lehenga", "blouse", "gown"],
      photos: {
        lehenga: { image: lehengaGold, alt: "Bride in a gold and red embroidered lehenga with a long veil", position: "50% 20%" },
        blouse: { image: blouseGreen, alt: "Back of a green brocade blouse with a tie lacing", position: "50% 70%" },
        gown: { ...garmentPhotos.gown, position: "50% 60%" },
      },
    },
  ],
};

export const girlsCollection: Collection = {
  title: "Girls’ Collection",
  href: "/collections/girls",
  description: "Festive and everyday outfits for girls, stitched to her own measurements.",
  lead: "Festive and everyday outfits, stitched to her own measurements.",
  photo: { image: bandhaniPink, alt: "Pink bandhani fabric with a gold border", position: "42% 50%" },
  detail: { image: tulleEmbroidered, alt: "Embroidered tulle fabric", position: "70% 50%" },
  girl: true,
  sections: [
    {
      id: "festive",
      title: "For celebrations",
      text: "Smaller versions of the grown-up favourites, cut so she can sit, run and dance.",
      layout: "list",
      feature: { image: bandhaniMagenta, alt: "Magenta bandhani fabric with small gold motifs", caption: "Fabric idea: bandhani" },
      garments: ["lehenga", "salwar-suit", "gown"],
      photos: {
        lehenga: { image: borderRed, alt: "Red fabric with a silver thread border", caption: "Fabric idea: a worked border" },
        "salwar-suit": { image: silkPaisley, alt: "Red silk with woven paisleys", caption: "Fabric idea: woven silk" },
        gown: { image: tulleEmbroidered, alt: "Embroidered tulle fabric", position: "80% 50%", caption: "Fabric idea: embroidered tulle" },
      },
    },
    {
      id: "everyday",
      title: "For every day",
      text: "Simple shapes in the fabric you choose.",
      layout: "list",
      tone: "burgundy",
      feature: { image: fabricStack, alt: "Stack of folded printed fabrics", caption: "Fabric idea: printed cotton" },
      garments: ["kurti", "suit", "palazzo"],
      photos: {
        kurti: { image: embroidery, alt: "Pale cloth embroidered in coloured thread", caption: "Fabric idea: thread embroidery" },
        suit: { image: fabricWall, alt: "Shelves filled with folded fabrics", position: "50% 20%", caption: "Fabric idea: a matching pair" },
      },
    },
  ],
  note: {
    title: "Measurements for children",
    text: "A parent or guardian gives a girl's measurements and approves the order. We do not need a photograph of her to make an outfit.",
  },
};

export const collectionsPage = {
  title: "Collections",
  description: "Women’s and girls’ ethnic, festive and bridal wear by AFSAIRA, made to measure.",
  lead: "Choose a shape to begin with. Fabric, colour, length and fit are yours to decide.",
  items: [
    { collection: womenCollection, photo: { image: brideWindow, alt: "Bride in a red embroidered lehenga seated beside a dark window", position: "78% 50%" } },
    { collection: girlsCollection, photo: { image: bandhaniPink, alt: "Pink bandhani fabric with a gold border", position: "60% 50%" } },
  ] satisfies { collection: Collection; photo: StackPhoto }[],
};
