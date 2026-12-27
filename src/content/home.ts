import finishing from "@/assets/film/finishing.webp";
import cloth from "@/assets/film/cloth.webp";
import cutting from "@/assets/film/cutting.webp";
import embroidery from "@/assets/film/embroidery.webp";
import heroTall from "@/assets/film/hero-tall.webp";
import heroWide from "@/assets/film/hero-wide.webp";
import stitching from "@/assets/film/stitching.webp";
import brideVeil from "@/assets/photos/bride-veil.webp";
import campaignDupatta from "@/assets/photos/campaign-dupatta.webp";
import dressForm from "@/assets/photos/dress-form.webp";
import threadwork from "@/assets/photos/embroidery.webp";
import kurtiCourtyard from "@/assets/photos/kurti-courtyard.webp";
import lehengaSeated from "@/assets/photos/lehenga-seated.webp";
import measuring from "@/assets/photos/measuring.webp";
import parcel from "@/assets/photos/parcel.webp";
import sareeEvening from "@/assets/photos/saree-evening.webp";
import silkPaisley from "@/assets/photos/silk-paisley.webp";
import tapeHands from "@/assets/photos/tape-hands.webp";
import tulle from "@/assets/photos/tulle-embroidered.webp";

/** All homepage wording, pictures and films. Edit text here; no layout code needed. */

/**
 * The opening. The film is a sample. To use AFSAIRA's own, put two files in
 * public/film (one wide, one upright) with new names, change the names here, and
 * replace the two still pictures, which show until the film has loaded.
 */
export const hero = {
  headline: ["Elegance,", "handcrafted."],
  text: "Where every stitch tells a story.",
  primary: { label: "Explore the Collection", href: "/collections" },
  secondary: { label: "Book Custom Stitching", href: "/custom-stitching" },
  film: { wide: "/film/hero-wide-1.mp4", tall: "/film/hero-tall-1.mp4" },
  still: {
    wide: heroWide,
    tall: heroTall,
    alt: "In a workshop: hands smoothing cloth, beads being sewn onto a flower border, and a sewing machine at work",
  },
};

/** Shown wherever the pictures are not AFSAIRA's own yet. */
export const sampleNote = "These are sample photographs. Pictures of AFSAIRA outfits will replace them.";

export const intro = {
  statement: "Every AFSAIRA outfit begins with the person who will wear it.",
  text: "You tell us the occasion, the fabric and the fit you like. We take your measurements, settle the design and the price with you, then cut and stitch.",
  link: { label: "About AFSAIRA", href: "/about" },
};

/** Five chapters, each with a place of its own in components/home/signature.tsx. */
export const signature = {
  title: "The signature collection",
  chapters: {
    bridal: {
      title: "Bridal Couture",
      text: "Lehengas, blouses and gowns for the wedding and every day around it. Tell us your date first, and we plan the handwork backwards from it.",
      link: { label: "See bridal wear", href: "/collections/women#bridal" },
      photo: { image: brideVeil, alt: "Bride in a deep plum veil with a gold border, looking away from a dark painted door", position: "50% 40%" },
    },
    ethnic: {
      title: "Designer Ethnic Wear",
      text: "Kurtis, suits, salwar suits and palazzos for work, visits and long days, in the fabric and length you choose.",
      link: { label: "See ethnic wear", href: "/collections/women#ethnic" },
      photo: { image: kurtiCourtyard, alt: "Woman in a pale green embroidered kurta standing in a sunlit courtyard", position: "50% 40%" },
      detail: { image: tulle, alt: "Sheer cloth embroidered with small flowers and beads" },
    },
    festive: {
      title: ["Festive", "Collections"],
      text: "Colour and embroidery for the days you dress up.",
      link: { label: "See festive wear", href: "/collections/women#festive" },
      photo: { image: lehengaSeated, alt: "Woman seated on the floor of a dark panelled room, her rose and gold lehenga spread around her", position: "50% 78%" },
    },
    bespoke: {
      title: "Bespoke Tailoring",
      text: "One outfit, cut to one set of measurements. Yours.",
      link: { label: "Book custom stitching", href: "/custom-stitching" },
      photo: { image: dressForm, alt: "Measuring tape draped over a dress form" },
    },
    contemporary: {
      title: "Contemporary Elegance",
      text: "Clean drapes and lace sleeves for evenings that are not a wedding.",
      link: { label: "Find ideas in the design gallery", href: "/gallery" },
      photo: { image: sareeEvening, alt: "Woman in a red saree with a black lace blouse, one hand on her hip", position: "50% 20%" },
    },
  },
  girls: {
    title: "For girls, too",
    text: "Festive and everyday outfits, made in her size. A parent or guardian gives the measurements and approves the order.",
    link: { label: "See the girls’ collection", href: "/collections/girls" },
    /** Shown with fabric, never with photographs of children. */
    photo: { image: threadwork, alt: "Pale cloth embroidered with small flowers in coloured thread" },
  },
};

/** The five stages of the work, each filling the screen in turn. */
export const craft = {
  title: "Great design begins long before the first stitch.",
  text: "Between your measurements and the finished outfit lies the quiet work of a designer and a master tailor. This is what it looks like.",
  chapters: [
    { title: "Fabric selection", text: "The cloth is laid out, smoothed flat by hand and checked, whether it is one you have been saving or one we found for you.", film: "/film/cloth-1.mp4", still: cloth, alt: "Two hands smoothing pale cloth across a cutting table" },
    { title: "Precision cutting", text: "Each custom outfit is cut to your own measurements, with the ease and length you ask for.", film: "/film/cutting-1.mp4", still: cutting, alt: "Tailor cutting pale cloth with heavy shears" },
    { title: "Hand embroidery", text: "Beads, thread and sequins are sewn onto cloth stretched over a wooden frame, one flower at a time.", film: "/film/embroidery-1.mp4", still: embroidery, alt: "Hand sewing beads onto a border of small flowers" },
    { title: "Professional stitching", text: "Close or loose, short or long: tell us how you like it to sit, and we stitch to that.", film: "/film/stitching-1.mp4", still: stitching, alt: "Hands guiding cloth through a black and gold sewing machine" },
    { title: "Final finishing", text: "Borders, necklines, sleeves and lining follow the design you approved. Then the outfit is pressed and checked.", film: "/film/finishing-1.mp4", still: finishing, alt: "Iron passing over pale cloth with a wide lace border" },
  ],
  note: "Sample film from an embroidery and tailoring workshop. AFSAIRA’s own will replace it.",
};

/** From the first conversation to the finished outfit. */
export const bespoke = {
  title: "From first sketch to final fitting",
  text: "Four steps, from a first conversation to a finished outfit. Nothing is cut until you have approved the design and the price.",
  steps: [
    { title: "Consultation", text: "Tell us the occasion, the garment and the date, and add pictures you like. We reply with a design and a written quotation.", photo: { image: silkPaisley, alt: "Black and red silk with a woven paisley pattern", position: "80% 20%" } },
    { title: "Measurement", text: "Enter your measurements online, or book an appointment to be measured in person.", photo: { image: measuring, alt: "Woman being measured at the waist in a sewing studio", position: "50% 40%" } },
    { title: "Fitting", text: "Your outfit is cut and stitched to your measurements and the fit you chose. You try it on, and we adjust what needs adjusting.", photo: { image: tapeHands, alt: "Hands holding a measuring tape beside a sewing machine" } },
    { title: "Delivery", text: "Pressed, packed and sent to you. We are starting with Delhi NCR, and the rest of India will follow.", photo: { image: parcel, alt: "Parcel wrapped in brown paper with a blue ribbon" } },
  ],
  primary: { label: "Book Your Custom Stitching", href: "/custom-stitching" },
  secondary: { label: "Ask us a question", href: "/contact" },
  startTitle: "Three ways to begin",
  starts: [
    { title: "Bring your fabric", text: "Have a cloth you already love? We cut and stitch it to your measurements." },
    { title: "Let us find the fabric", text: "Tell us the look and your budget. We source the fabric and make the complete outfit." },
    { title: "Start from a design", text: "Share a photo, a sketch or an idea. We adapt the details and the fitting to suit you." },
  ],
};

export const gallery = {
  title: "Design gallery",
  text: "Shapes, colours and borders to start a conversation. These are sample photographs, and pictures of AFSAIRA pieces will take their place.",
  /** Used once every picture is AFSAIRA's own. */
  ownText: "Shapes, colours and borders from outfits we have made, to start a conversation about yours.",
  link: { label: "Visit the design gallery", href: "/gallery" },
};

type Quote = { words: string; name: string; outfit: string };

export const testimonials = {
  title: "In their words",
  /** Only real words from real customers who agreed to it. While this is empty, the page says that they are still to come. */
  quotes: [] as Quote[],
  placeholder:
    "Reviews will appear here once customers have worn their outfits and agreed to share their words.",
};

/** The closing picture, just above the foot of the page. */
export const finale = {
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

export const newsletter = {
  title: "Letters from AFSAIRA",
  text: "Email sign-up is not open yet. New collections will be announced here first.",
};
