import cloth from "@/assets/film/cloth.webp";
import embroidery from "@/assets/film/embroidery.webp";
import stitching from "@/assets/film/stitching.webp";
import bandhaniPink from "@/assets/photos/bandhani-pink.webp";
import brideVeil from "@/assets/photos/bride-veil.webp";
import brideWindow from "@/assets/photos/bride-window.webp";
import cutting from "@/assets/photos/cutting.webp";
import embroideryHands from "@/assets/photos/embroidery.webp";
import fabricStack from "@/assets/photos/fabric-stack.webp";
import fabricWall from "@/assets/photos/fabric-wall.webp";
import silkPaisley from "@/assets/photos/silk-paisley.webp";
import tapeHands from "@/assets/photos/tape-hands.webp";
import veilRed from "@/assets/photos/veil-red.webp";
import greyLehenga from "@/assets/products/grey-lehenga-front.webp";
import blueSuit from "@/assets/products/blue-suit-front.webp";
import emeraldSeated from "@/assets/products/emerald-palazzo-seated.webp";
import goldLehenga from "@/assets/products/gold-lehenga-front.webp";
import pantsSide from "@/assets/products/ivory-pants-side.webp";
import lilacSuit from "@/assets/products/lilac-suit-front.webp";
import tealSuit from "@/assets/products/teal-suit-front.webp";
import redLehengaDetail from "@/assets/products/red-lehenga-detail.webp";
import lehengaRed from "@/assets/photos/lehenga-red.webp";
import pinkKurti from "@/assets/products/pink-kurti-front.webp";
import type { StackPhoto } from "@/components/three-d/photo-stack";
import type { CategoryId } from "@/shared/content/categories";

/**
 * Homepage pictures, films and the wording that rarely changes. The opening
 * words, the banner and the order of the sections are set under /admin/homepage
 * (their starting values are in src/shared/settings.ts in the backend).
 */

/**
 * The opening film is a sample. AFSAIRA's own is uploaded under /admin/homepage,
 * or takes the place of these files under the same names.
 */
export const hero = {
  primary: { label: "Explore collection", href: "/shop" },
  secondary: { label: "Book custom stitching", href: "/custom-stitching" },
  film: { wide: "/videos/afsaira-fashion-campaign.mp4", tall: "/videos/afsaira-fashion-campaign-mobile.mp4" },
  still: {
    wide: { src: "/images/afsaira-hero-poster.webp", width: 1920, height: 1080 },
    tall: { src: "/images/afsaira-hero-poster-mobile.webp", width: 720, height: 1280 },
    alt: "A woman in a shimmering embroidered lehenga turns slowly in the evening light",
  },
};

/** Shown wherever the pictures are not AFSAIRA's own yet. */
export const sampleNote = "These are sample photographs. Pictures of AFSAIRA’s own pieces will replace them.";

export const runway = { title: "Find your piece", link: { label: "Shop everything", href: "/shop" } };
/** One photograph for each category, until its own products have one. Girls' wear is shown with fabric, never with children. */
const categoryPhotos: Record<CategoryId, StackPhoto> = {
  kurtis: { image: pinkKurti }, pants: { image: pantsSide }, palazzos: { image: emeraldSeated }, lehenga: { image: greyLehenga }, "salwar-suits": { image: tealSuit },
  "ethnic-wear": { image: blueSuit }, festive: { image: goldLehenga }, bridal: { image: lehengaRed }, girls: { image: bandhaniPink, position: "25% 50%" }, "new-arrivals": { image: lilacSuit },
};
/** A category that AFSAIRA added itself gets one of the fabric photographs. */
export const categoryPhoto = (id: string): StackPhoto => (Object.hasOwn(categoryPhotos, id) ? categoryPhotos[id as CategoryId] : { image: silkPaisley });

export const featured = { title: "Ready to wear", text: "Finished outfits. Choose your size, order online, and wear it.", link: { label: "Shop ready to wear", href: "/shop" } };

export const ordering = {
  title: "How to order",
  steps: [
    { title: "Choose your size", text: "Open a piece, pick the size and colour, and put it in your bag." },
    { title: "Order online", text: "Sign in, tell us where to send it, and choose how you pay." },
    { title: "Wear it", text: "We pack it and send it to you. You can follow it in your account." },
  ],
};

/** The two ways to an outfit, side by side below the opening. The first shows pieces from the shop. */
export const ways = {
  title: "Two ways to wear AFSAIRA",
  ready: { title: "Ready to wear", text: "Finished outfits. Choose your size, order online, and wear it.", link: { label: "Shop ready to wear", href: "/shop" } },
  made: {
    title: "Custom stitching", text: "Your fabric, your design. Meet us at the store or at home, and we stitch it for you.", link: { label: "Book custom stitching", href: "/custom-stitching" },
    photos: [cutting, tapeHands, embroideryHands, silkPaisley],
  },
};

export const bridal = {
  title: ["For the day", "you will remember"],
  text: "Lehengas, blouses and dupattas for the wedding and every day around it. Tell us your date first, and we plan the handwork backwards from it.",
  link: { label: "See bridal wear", href: "/shop/bridal" },
  second: { label: "Talk to us about yours", href: "/custom-stitching?garment=lehenga" },
  cloth: redLehengaDetail,
  /** Left, right, and the one in front. */
  photos: [
    { image: brideVeil, alt: "Bride in a deep plum veil with a gold border", position: "50% 40%" },
    { image: brideWindow, alt: "Bride in a red embroidered lehenga seated beside a dark window", position: "82% 50%" },
    { image: veilRed, alt: "Bride lifting a red veil edged with silver embroidery", position: "50% 50%" },
  ],
};

/** The house's own story: moving silk, then three stages of the work. */
export const craft = {
  title: "Great design begins long before the first stitch.",
  text: "Between a first idea and the finished outfit lies the quiet work of a designer and a master tailor.",
  link: { label: "About AFSAIRA", href: "/about" },
  chapters: [
    { title: "The fabric", text: "Laid out, smoothed flat by hand and checked, whether it is one you have been saving or one we found for you.", film: "/film/cloth-1.mp4", still: cloth, alt: "Two hands smoothing pale cloth across a cutting table" },
    { title: "The handwork", text: "Beads, thread and sequins, sewn onto cloth stretched over a wooden frame, one flower at a time.", film: "/film/embroidery-1.mp4", still: embroidery, alt: "Hand sewing beads onto a border of small flowers" },
    { title: "The stitching", text: "Close or loose, short or long. We cut and stitch it the way you like it to sit.", film: "/film/stitching-1.mp4", still: stitching, alt: "Hands guiding cloth through a black and gold sewing machine" },
  ],
  note: "Sample film from an embroidery and tailoring workshop. AFSAIRA’s own will replace it.",
};

/** Custom stitching: two ways to meet, and what follows. */
export const bespoke = {
  title: "Made only for you",
  text: "Bring a fabric, a picture or just an idea. We talk it through in person and take care of every detail there.",
  photos: { store: { image: fabricWall, position: "50% 60%" }, home: { image: fabricStack } } satisfies Record<string, StackPhoto>,
  steps: [
    { title: "Ask for a time", text: "Choose a day at the store or at home. We confirm it, or propose another." },
    { title: "Meet us", text: "See fabrics, settle the design and leave the rest to us." },
    { title: "Say yes", text: "You get the price in writing. Nothing is cut before you approve it." },
  ],
  link: { label: "Book custom stitching", href: "/custom-stitching" },
};

export const gallery = {
  title: "The gallery",
  text: "Shapes, colours and borders to start a conversation. These are sample photographs, and pictures of AFSAIRA pieces will take their place.",
  /** Used once every picture is AFSAIRA's own. */
  ownText: "Shapes, colours and borders from outfits we have made, to start a conversation about yours.",
  link: { label: "Open the gallery", href: "/gallery" },
};

type Quote = { words: string; name: string; outfit: string };

export const testimonials = {
  title: "In their words",
  /** Only real words from real customers who agreed to it. While this is empty, the page says that they are still to come. */
  quotes: [] as Quote[],
  placeholder:
    "Reviews will appear here once customers have worn their outfits and agreed to share their words.",
};

export const newsletter = {
  title: "Letters from AFSAIRA",
  text: "Email sign-up is not open yet. New collections will be announced here first.",
};
