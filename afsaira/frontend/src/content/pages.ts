import blouseGreen from "@/assets/photos/blouse-green.webp";
import brideWindow from "@/assets/photos/bride-window.webp";
import cutting from "@/assets/photos/cutting.webp";
import embroidery from "@/assets/photos/embroidery.webp";
import fabricStack from "@/assets/photos/fabric-stack.webp";
import fabricWall from "@/assets/photos/fabric-wall.webp";
import kurtaPink from "@/assets/photos/kurta-pink.webp";
import silkPaisley from "@/assets/photos/silk-paisley.webp";
import parcel from "@/assets/photos/parcel.webp";
import type { StackPhoto } from "@/components/three-d/photo-stack";

/** Wording and sample photographs for the About, Contact and message pages. */

export const about = {
  title: "A boutique for clothes made with you in mind",
  photo: { image: brideWindow, alt: "Bride in a red embroidered lehenga seated beside a dark window", position: "82% 50%" } satisfies StackPhoto,
  lead: "AFSAIRA designs, sells and stitches ethnic, festive and bridal wear for women and girls.",
  statement:
    "We sit down with you, settle the design and the price together, and only then pick up the scissors.",
  text: [
    "Some customers arrive with a fabric they have been saving. Others have a photograph, or only a date and a feeling. All of those are good places to start.",
    "We talk through the shape, the length and the finish, and send a quotation. If you are happy with it, your outfit is cut for you and for no one else.",
  ],
  /**
   * AFSAIRA's own story: how it began, in the owner's words. While this is
   * null the page says that it is still to come. Write only what is true.
   */
  story: null as string[] | null,
  storyTitle: "Our story",
  storyToCome: "How AFSAIRA began, told by the people who began it, will be written here.",
  storyPhoto: { image: embroidery, alt: "Pale cloth embroidered in coloured thread" } satisfies StackPhoto,
  peopleTitle: "The people behind it",
  /** Stand in for the portraits, in the order of site.people. */
  portraits: [{ image: silkPaisley }, { image: fabricStack }] as [StackPhoto, StackPhoto],
  makesTitle: "What we make",
  other: { title: "Something else?", text: "Describe it to us. A jacket, a skirt or a dupatta is welcome too.", link: "Tell us about it" },
  place: {
    title: "Where we work",
    text: "We are starting with customers in Delhi NCR, and plan to deliver across India.",
    photo: { image: cutting, alt: "Hands cutting blue cloth along a paper pattern", position: "50% 60%" } satisfies StackPhoto,
  },
};

export const contact = {
  title: "Contact",
  lead: "Ask about a piece, an order or an idea. We answer by email or phone.",
  photo: { image: fabricWall, alt: "Shelves filled with folded fabrics and a red chair", position: "70% 80%" } satisfies StackPhoto,
  detail: { image: fabricStack, alt: "Folded fabrics in a stack" } satisfies StackPhoto,
  detailsTitle: "Reach us",
  formLink: { label: "Book Your Custom Stitching", href: "/custom-stitching" },
  formTitle: "Write to us",
  formPhoto: { image: silkPaisley, alt: "Silk with a paisley pattern" } satisfies StackPhoto,
  questionsTitle: "Common questions",
  questions: [
    {
      q: "Can I use my own fabric?",
      a: "Yes. We check it with you first, so we both know there is enough for the design.",
    },
    {
      q: "How much does custom stitching cost?",
      a: "Every custom outfit is priced on its own, so there is no fixed list. We send you a quotation, and nothing is cut until you approve it.",
    },
    {
      q: "Do I pay in advance?",
      a: "Some orders need an advance payment. If yours does, the quotation will say how much.",
    },
    {
      q: "Do I have to measure myself?",
      a: "No. We never ask you for measurements on the website. For custom stitching you visit the store or we come to you, and we take care of it there.",
    },
    {
      q: "Can you finish by a certain date?",
      a: "Tell us the date when you first write. We will say whether we can meet it before you approve anything.",
    },
    {
      q: "Where do you deliver?",
      a: "We are starting with Delhi NCR. If you live elsewhere in India, ask us before you order.",
    },
  ],
};

/** Photographs for short pages: not open yet, not found, did not load. */
export const messagePhotos = {
  closed: { image: kurtaPink, position: "50% 25%" },
  tracking: { image: parcel },
  lost: { image: blouseGreen, position: "50% 40%" },
} satisfies Record<string, StackPhoto>;

export const stitchingCta = {
  title: "Have something in mind?",
  text: "Bring a fabric, a picture or just an idea.",
  link: { label: "Book Your Custom Stitching", href: "/custom-stitching" },
};
