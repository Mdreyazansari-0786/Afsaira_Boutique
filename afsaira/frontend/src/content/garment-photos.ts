import blouseGreen from "@/assets/photos/blouse-green.webp";
import gownRed from "@/assets/photos/gown-red.webp";
import pantsIvory from "@/assets/products/ivory-pants-front.webp";
import kurtaBlack from "@/assets/photos/kurta-black.webp";
import kurtiSage from "@/assets/photos/kurti-sage.webp";
import lehengaRed from "@/assets/photos/lehenga-red.webp";
import palazzoCream from "@/assets/photos/palazzo-cream.webp";
import salwarCream from "@/assets/photos/salwar-cream.webp";
import suitCream from "@/assets/photos/suit-cream.webp";
import tulleEmbroidered from "@/assets/photos/tulle-embroidered.webp";
import type { StackPhoto } from "@/components/three-d/photo-stack";
import type { GarmentChoice } from "@/shared/enquiry/options";

/** One sample photograph per garment, used in the booking form. */
export const garmentPhotos: Record<GarmentChoice, StackPhoto> = {
  kurti: { image: kurtiSage, alt: "Pale green embroidered kurti", position: "50% 25%" },
  suit: { image: suitCream, alt: "Cream kurta and trousers with embroidered borders", position: "50% 10%" },
  "salwar-suit": { image: kurtaBlack, alt: "Black kurta and salwar with a printed dupatta", position: "50% 30%" },
  salwar: { image: salwarCream, alt: "Cream salwar worn with a short printed kurti", position: "50% 80%" },
  pants: { image: pantsIvory, alt: "Ivory trousers worn under a long kurta", position: "50% 80%" },
  palazzo: { image: palazzoCream, alt: "Cream wide trousers with an embroidered hem", position: "50% 50%" },
  lehenga: { image: lehengaRed, alt: "Red lehenga with all-over embroidery", position: "50% 20%" },
  blouse: { image: blouseGreen, alt: "Back of a green brocade blouse with a tie lacing", position: "50% 60%" },
  gown: { image: gownRed, alt: "Long red printed gown with a dupatta", position: "50% 70%" },
  other: { image: tulleEmbroidered, alt: "Embroidered tulle fabric" },
};
