import type { StaticImageData } from "next/image";
import bandhaniPink from "@/assets/photos/bandhani-pink.webp";
import brideWindow from "@/assets/photos/bride-window.webp";
import heroLehenga from "@/assets/photos/hero-lehenga.webp";
import kurtiSage from "@/assets/photos/kurti-sage.webp";
import lehengaSeated from "@/assets/photos/lehenga-seated.webp";
import { galleryItems } from "./gallery";

/** All homepage wording and pictures. Edit text here; no layout code needed. */

export const hero = {
  lines: ["Crafted", "Around", "You."],
  text: "Made-to-measure ethnic, festive and bridal wear for women and girls. Bring your own fabric or let us find it, and we will cut it to your measurements.",
  primary: { label: "Book Your Custom Stitching", href: "/custom-stitching" },
  secondary: { label: "Explore Collections", href: "#collections" },
  /**
   * To use a photograph of AFSAIRA's own work, put it in src/assets/photos,
   * import it above and set `placeholder` to false. `position` is the part of
   * the picture to keep in view when it is cropped.
   */
  photo: {
    image: heroLehenga,
    alt: "Woman in a red velvet lehenga with gold embroidery, holding a sheer gold-edged dupatta",
    position: "60% 14%",
    placeholder: true,
  },
};

export const intro = {
  statement: "Every AFSAIRA outfit begins with the person who will wear it.",
  text: "You tell us the occasion, the fabric and the fit you like. We take your measurements, settle the design and the price with you, then cut and stitch.",
};

export const stitching = {
  title: "Three ways to begin",
  options: [
    {
      title: "Bring your fabric",
      text: "Have a cloth you already love? We cut and stitch it to your measurements.",
    },
    {
      title: "Let us find the fabric",
      text: "Tell us the look and your budget. We source the fabric and make the complete outfit.",
    },
    {
      title: "Start from a design",
      text: "Share a photo, a sketch or an idea. We adapt the details and the fitting to suit you.",
    },
  ],
  cta: { label: "Book Your Custom Stitching", href: "/custom-stitching" },
};

export type Category = {
  title: string;
  text: string;
  href: string;
  image: StaticImageData;
  alt: string;
  /** Part of the picture to keep in view when cropped, e.g. "50% 20%". */
  position?: string;
  shape: "tall" | "wide";
};

export const categories: { title: string; note: string; items: Category[] } = {
  title: "Collections",
  note: "These are sample photographs. Pictures of AFSAIRA outfits will replace them.",
  items: [
    {
      title: "Women's Ethnic Wear",
      text: "Kurtis, suits, salwar suits and palazzos.",
      href: "/collections/women#ethnic",
      image: kurtiSage,
      alt: "Woman in a pale green embroidered kurti, standing in sunlight",
      position: "50% 22%",
      shape: "tall",
    },
    {
      title: "Festive Collection",
      text: "Colour and embroidery for the days you dress up.",
      href: "/collections/women#festive",
      image: lehengaSeated,
      alt: "Woman seated with a red and gold flared lehenga spread around her",
      position: "50% 72%",
      shape: "wide",
    },
    {
      title: "Bridal & Occasion Wear",
      text: "Lehengas, blouses and gowns, fitted to you.",
      href: "/collections/women#bridal",
      image: brideWindow,
      alt: "Bride in a red embroidered lehenga seated beside a dark window",
      position: "80% 50%",
      shape: "wide",
    },
    {
      title: "Girls' Collection",
      text: "Festive and everyday outfits in her size.",
      href: "/collections/girls",
      image: bandhaniPink,
      alt: "Pink bandhani fabric with a gold border",
      shape: "tall",
    },
  ],
};

export const gallery = {
  title: "Design gallery",
  text: "Shapes, colours and borders to start a conversation. These are sample photographs, and pictures of AFSAIRA pieces will take their place.",
  link: { label: "Visit the design gallery", href: "/gallery" },
  items: galleryItems.slice(0, 5),
};

export const howItWorks = {
  title: "How custom stitching works",
  steps: [
    { title: "Send your enquiry", text: "Choose the garment, the fabric and the occasion, and add pictures you like." },
    { title: "Get measured", text: "Enter your measurements online or book an appointment to be measured in person." },
    { title: "Receive a quotation", text: "We review your request and send a price for your design." },
    { title: "Approve it", text: "Work starts only after you say yes. Some orders need an advance payment." },
    { title: "We cut and stitch", text: "Your outfit is made to your measurements and your chosen fit." },
    { title: "Delivery", text: "We are starting with Delhi NCR, and the rest of India will follow." },
  ],
};

export const reasons = {
  title: "Why choose AFSAIRA",
  items: [
    { title: "Cut for one person", text: "Each custom outfit is made to your own measurements, with the ease and length you ask for." },
    { title: "A price you approve first", text: "You see a quotation before production begins. Nothing is cut until you agree." },
    { title: "Your fabric or ours", text: "Use a cloth you own, or have us source one that suits the design and your budget." },
    { title: "Measured your way", text: "Fill in your measurements at home, or meet us and have them taken for you." },
  ],
};

export const testimonials = {
  title: "From our customers",
  placeholder:
    "Reviews will appear here once customers have worn their outfits and agreed to share their words.",
};

export const social = {
  title: "See what is on the cutting table",
  text: "Fabrics, fittings and finished outfits, shared on Instagram.",
};

export const newsletter = {
  title: "Letters from AFSAIRA",
  text: "Email sign-up is not open yet. New collections will be announced here first.",
};
