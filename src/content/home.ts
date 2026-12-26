import type { StaticImageData } from "next/image";
import bridal from "@/assets/silk/bridal.webp";
import ethnic from "@/assets/silk/ethnic.webp";
import festive from "@/assets/silk/festive.webp";
import girls from "@/assets/silk/girls.webp";
import studyBurgundy from "@/assets/silk/study-burgundy.webp";
import studyChampagne from "@/assets/silk/study-champagne.webp";
import studyEspresso from "@/assets/silk/study-espresso.webp";
import studyIvory from "@/assets/silk/study-ivory.webp";
import studyRose from "@/assets/silk/study-rose.webp";

/** All homepage wording and pictures. Edit text here; no layout code needed. */

export const hero = {
  lines: ["Crafted", "Around", "You."],
  text: "Made-to-measure ethnic, festive and bridal wear for women and girls. Bring your own fabric or let us find it, and we will cut it to your measurements.",
  primary: { label: "Book Your Custom Stitching", href: "/custom-stitching" },
  secondary: { label: "Explore Collections", href: "#collections" },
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
  shape: "tall" | "wide";
};

export const categories: { title: string; note: string; items: Category[] } = {
  title: "Collections",
  note: "Pictures are computer-drawn fabric studies. Photographs of AFSAIRA outfits will replace them.",
  items: [
    {
      title: "Women's Ethnic Wear",
      text: "Kurtis, suits, salwar suits and palazzos.",
      href: "/collections/women",
      image: ethnic,
      alt: "Champagne silk with burgundy embroidery",
      shape: "tall",
    },
    {
      title: "Festive Collection",
      text: "Colour and embroidery for the days you dress up.",
      href: "/collections/women",
      image: festive,
      alt: "Burgundy silk with a gold embroidered hem",
      shape: "wide",
    },
    {
      title: "Bridal & Occasion Wear",
      text: "Lehengas, blouses and gowns, fitted to you.",
      href: "/collections/women",
      image: bridal,
      alt: "Deep red silk falling in heavy folds with a gold border",
      shape: "wide",
    },
    {
      title: "Girls' Collection",
      text: "Festive and everyday outfits in her size.",
      href: "/collections/girls",
      image: girls,
      alt: "Rose silk with pale gold embroidery",
      shape: "tall",
    },
  ],
};

export const gallery = {
  title: "Design gallery",
  text: "Colours and borders to start a conversation. Photographs of finished pieces will take their place.",
  link: { label: "Visit the design gallery", href: "/gallery" },
  items: [
    { image: studyIvory, caption: "Ivory with gold thread" },
    { image: studyBurgundy, caption: "Burgundy with a vine border" },
    { image: studyChampagne, caption: "Champagne with burgundy thread" },
    { image: studyEspresso, caption: "Espresso with gold flowers" },
    { image: studyRose, caption: "Rose with pale gold thread" },
  ],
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
