import bandhaniPink from "@/assets/photos/bandhani-pink.webp";
import brideWindow from "@/assets/photos/bride-window.webp";
import campaignDupatta from "@/assets/photos/campaign-dupatta.webp";
import cutting from "@/assets/photos/cutting.webp";
import dressForm from "@/assets/photos/dress-form.webp";
import embroidery from "@/assets/photos/embroidery.webp";
import fabricStack from "@/assets/photos/fabric-stack.webp";
import kurtiSage from "@/assets/photos/kurti-sage.webp";
import lehengaBlush from "@/assets/photos/lehenga-blush.webp";
import lehengaGold from "@/assets/photos/lehenga-gold.webp";
import lehengaTwirl from "@/assets/photos/lehenga-twirl.webp";
import machine from "@/assets/photos/machine.webp";
import suitBlue from "@/assets/photos/suit-blue.webp";
import tapeHands from "@/assets/photos/tape-hands.webp";

/** All homepage wording and pictures. Edit text here; no layout code needed. */

export const hero = {
  lines: ["Crafted", "Around You."],
  text: "Personalized fashion, thoughtfully designed and beautifully tailored.",
  primary: { label: "Book Your Custom Stitching", href: "/custom-stitching" },
  secondary: { label: "Discover AFSAIRA", href: "/about" },
  /**
   * The campaign photograph: a sample, cut out below its embroidered hem.
   * `cloth` says where the cloth hangs, so that it can move: nine heights from
   * left to right, where it is held and where it ends (0 is the top of the
   * picture, 1 the bottom). Leave `cloth` out and the picture stays still. Set
   * `placeholder` to false once this is AFSAIRA's own campaign.
   */
  photo: {
    image: campaignDupatta,
    alt: "Woman in a dark studio looking over a wide burgundy dupatta with a gold embroidered hem",
    placeholder: true,
    cloth: {
      top: [0.397, 0.418, 0.445, 0.466, 0.473, 0.456, 0.432, 0.393, 0.346],
      hem: [0.95, 0.954, 0.958, 0.958, 0.953, 0.94, 0.923, 0.883, 0.848],
    },
  },
};

/** Shown wherever the pictures are not AFSAIRA's own yet. */
export const sampleNote = "These are sample photographs. Pictures of AFSAIRA outfits will replace them.";

export const intro = {
  statement: "Every AFSAIRA outfit begins with the person who will wear it.",
  text: "You tell us the occasion, the fabric and the fit you like. We take your measurements, settle the design and the price with you, then cut and stitch.",
  photo: { image: lehengaBlush, alt: "Woman turning in a blush lehenga with a sheer dupatta", position: "50% 60%" },
};

export const stitching = {
  title: "Custom stitching, your way",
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
  photos: [
    { image: dressForm, alt: "Measuring tape draped over a dress form" },
    { image: fabricStack, alt: "Stack of folded printed fabrics" },
    { image: tapeHands, alt: "Hands holding a measuring tape beside a sewing machine" },
  ],
};

export const women = {
  title: "Women’s fashion",
  text: "Kurtis, suits, salwar suits and palazzos for work, visits and long days, in the fabric and length you choose.",
  link: { label: "See the women’s collection", href: "/collections/women" },
  large: { image: kurtiSage, alt: "Woman in a pale green embroidered kurti, standing in sunlight", position: "50% 22%" },
  small: { image: suitBlue, alt: "Woman in a sky blue embroidered suit with a matching dupatta", position: "50% 30%" },
};

export const occasions = {
  title: "Bridal and festive wear",
  text: "For the wedding and every day around it. Tell us your date first, so we can plan the work backwards from it.",
  photo: { image: brideWindow, alt: "Bride in a red embroidered lehenga seated beside a dark window", position: "78% 50%" },
  items: [
    {
      title: "Bridal & Occasion Wear",
      text: "Lehengas, blouses and gowns, fitted to you.",
      href: "/collections/women#bridal",
      image: lehengaGold,
      alt: "Bride in a gold and red embroidered lehenga with a long veil",
      position: "50% 30%",
    },
    {
      title: "Festive Collection",
      text: "Colour and embroidery for the days you dress up.",
      href: "/collections/women#festive",
      image: lehengaTwirl,
      alt: "Woman turning in a red lehenga on a path between trees",
      position: "50% 62%",
    },
  ],
};

export const girls = {
  title: "Girls’ collection",
  text: "Festive and everyday outfits, made in her size. A parent or guardian gives the measurements and approves the order.",
  link: { label: "See the girls’ collection", href: "/collections/girls" },
  photo: { image: bandhaniPink, alt: "Pink bandhani fabric with a gold border" },
};

export const gallery = {
  title: "Design gallery",
  text: "Shapes, colours and borders to start a conversation. These are sample photographs, and pictures of AFSAIRA pieces will take their place.",
  /** Used once every picture is AFSAIRA's own. */
  ownText: "Shapes, colours and borders from outfits we have made, to start a conversation about yours.",
  link: { label: "Visit the design gallery", href: "/gallery" },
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

export const craft = {
  title: "Craftsmanship",
  text: "The work between your measurements and the finished outfit.",
  items: [
    {
      title: "Cut for one person",
      text: "Each custom outfit is cut to your own measurements, with the ease and length you ask for.",
      image: cutting,
      alt: "Hands cutting blue cloth along a paper pattern",
    },
    {
      title: "Stitched to your fit",
      text: "Close or loose, short or long: tell us how you like it to sit, and we stitch to that.",
      image: machine,
      alt: "Fingers guiding cloth under the needle of a sewing machine",
    },
    {
      title: "Finished in detail",
      text: "Borders, necklines, sleeves and lining follow the design you approved.",
      image: embroidery,
      alt: "Embroidery in coloured thread on pale cloth, close up",
    },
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
