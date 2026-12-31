import type { StaticImageData } from "next/image";
import bandhaniMagenta from "@/assets/photos/bandhani-magenta.webp";
import bandhaniPink from "@/assets/photos/bandhani-pink.webp";
import tulle from "@/assets/photos/tulle-embroidered.webp";
import blackBack from "@/assets/products/black-suit-back.webp";
import blackFront from "@/assets/products/black-suit-front.webp";
import blueDetail from "@/assets/products/blue-suit-detail.webp";
import blueFront from "@/assets/products/blue-suit-front.webp";
import blueSide from "@/assets/products/blue-suit-side.webp";
import blushBack from "@/assets/products/blush-lehenga-back.webp";
import blushDetail from "@/assets/products/blush-lehenga-detail.webp";
import blushFront from "@/assets/products/blush-lehenga-front.webp";
import coralDetail from "@/assets/products/coral-suit-detail.webp";
import coralFront from "@/assets/products/coral-suit-front.webp";
import coralSide from "@/assets/products/coral-suit-side.webp";
import emeraldFront from "@/assets/products/emerald-palazzo-front.webp";
import emeraldSeated from "@/assets/products/emerald-palazzo-seated.webp";
import goldDetail from "@/assets/products/gold-lehenga-detail.webp";
import goldFront from "@/assets/products/gold-lehenga-front.webp";
import greyDetail from "@/assets/products/grey-lehenga-detail.webp";
import greyFront from "@/assets/products/grey-lehenga-front.webp";
import pantsFront from "@/assets/products/ivory-pants-front.webp";
import pantsSide from "@/assets/products/ivory-pants-side.webp";
import ivoryBack from "@/assets/products/ivory-suit-back.webp";
import ivoryDupatta from "@/assets/products/ivory-suit-dupatta.webp";
import ivoryFront from "@/assets/products/ivory-suit-front.webp";
import ivorySide from "@/assets/products/ivory-suit-side.webp";
import lilacFront from "@/assets/products/lilac-suit-front.webp";
import lilacSide from "@/assets/products/lilac-suit-side.webp";
import pinkDetail from "@/assets/products/pink-kurti-detail.webp";
import pinkFront from "@/assets/products/pink-kurti-front.webp";
import plumDetail from "@/assets/products/plum-salwar-detail.webp";
import plumFront from "@/assets/products/plum-salwar-front.webp";
import plumTop from "@/assets/products/plum-salwar-top.webp";
import redDetail from "@/assets/products/red-lehenga-detail.webp";
import redFront from "@/assets/products/red-lehenga-front.webp";
import sageDetail from "@/assets/products/sage-kurti-detail.webp";
import sageFront from "@/assets/products/sage-kurti-front.webp";
import sageSide from "@/assets/products/sage-kurti-side.webp";
import tealDetail from "@/assets/products/teal-suit-detail.webp";
import tealFront from "@/assets/products/teal-suit-front.webp";
import type { Product, ProductPicture, View } from "@/shared/shop/product";
import type { CategoryId } from "@/shared/content/categories";
import type { GarmentId } from "@/shared/content/garments";

/**
 * Stand-ins, shown only while AFSAIRA has published nothing of its own. Each is
 * marked "Sample" on the page, has no price, no sizes and no stock, and cannot be
 * bought. The words describe the photograph and claim nothing more. Publish the
 * first piece of AFSAIRA's own under /admin/products and all of these disappear.
 */

type Shot = [View, StaticImageData, string];
function sample(id: string, name: string, text: string, garment: GarmentId, categories: CategoryId[], shots: [Shot, ...Shot[]], marks: { featured?: boolean; isNew?: boolean } = {}): Product {
  const pictures = shots.map(([view, { src, width, height, blurDataURL }, alt]) => ({ src, width, height, blurDataURL, view, alt, colour: null })) as [ProductPicture, ...ProductPicture[]];
  return {
    id: `sample-${id}`, slug: `sample-${id}`, name, text, description: null, fabric: null, care: null, garment, categories, pictures,
    price: null, salePrice: null, sizes: [], colours: [], stock: {}, featured: false, isNew: false, sample: true, trial: false, ...marks,
  };
}

export const sampleProducts: Product[] = [
  sample("ivory-suit", "Ivory Border Suit", "Ivory kurta and trousers, edged with a small woven border.", "suit", ["salwar-suits", "ethnic-wear", "festive"], [
    ["front", ivoryFront, "Woman in an ivory kurta and trousers with a red and green border"],
    ["back", ivoryBack, "The ivory kurta from behind"],
    ["other", ivorySide, "The ivory kurta from the side"],
    ["other", ivoryDupatta, "The ivory suit worn with a red printed dupatta"],
  ], { featured: true, isNew: true }),
  sample("blush-lehenga", "Blush Embroidered Lehenga", "Pale pink flowers all over, with a sheer dupatta.", "lehenga", ["lehenga", "bridal", "festive"], [
    ["front", blushFront, "Woman in a pale pink embroidered lehenga"],
    ["back", blushBack, "The pale pink lehenga from behind"],
    ["detail", blushDetail, "Embroidery on the pale pink lehenga, close up"],
  ], { featured: true, isNew: true }),
  sample("sage-kurti", "Sage Embroidered Kurti", "Pale green, with tone-on-tone embroidery at the neck.", "kurti", ["kurtis", "ethnic-wear"], [
    ["front", sageFront, "Woman in a pale green embroidered kurti"],
    ["other", sageSide, "The pale green kurti from the side"],
    ["detail", sageDetail, "Embroidery on the pale green kurti, close up"],
  ], { featured: true, isNew: true }),
  sample("red-lehenga", "Crimson Bridal Lehenga", "Deep red, embroidered from waist to hem, with a veil.", "lehenga", ["bridal", "lehenga"], [
    ["front", redFront, "Bride in a deep red lehenga and veil"],
    ["detail", redDetail, "Embroidery on the red lehenga, close up"],
  ], { featured: true }),
  sample("emerald-palazzo", "Emerald Palazzo Set", "Wide trousers and a kurta in one deep green.", "palazzo", ["palazzos", "ethnic-wear", "festive"], [
    ["front", emeraldFront, "Woman in a deep green kurta and wide palazzo trousers"],
    ["other", emeraldSeated, "The deep green palazzo set, worn seated"],
  ], { featured: true, isNew: true }),
  sample("ivory-pants", "Ivory Tailored Pants", "Straight ivory trousers with a small flower border.", "pants", ["pants"], [
    ["front", pantsFront, "Ivory trousers with a flower border at the hem"],
    ["other", pantsSide, "The ivory trousers from the side"],
  ], { isNew: true }),
  sample("plum-salwar", "Plum Salwar Suit", "Plum block-print kurta, lace cuffs and cream salwar.", "salwar-suit", ["salwar-suits", "ethnic-wear"], [
    ["front", plumFront, "Woman in a plum printed kurta and cream salwar"],
    ["other", plumTop, "The upper half of the plum suit"],
    ["detail", plumDetail, "The print and lace cuffs of the plum suit, close up"],
  ], { featured: true }),
  sample("coral-suit", "Coral Embroidered Suit", "Warm coral with white embroidery and a sheer dupatta.", "suit", ["salwar-suits", "festive"], [
    ["front", coralFront, "Woman in a coral suit with a dupatta"],
    ["other", coralSide, "The coral suit from the side"],
    ["detail", coralDetail, "The coral suit, close up"],
  ], { isNew: true }),
  sample("teal-suit", "Teal Embroidered Suit", "Deep teal with light thread work and a printed dupatta.", "suit", ["salwar-suits", "ethnic-wear"], [
    ["front", tealFront, "Woman in a deep teal embroidered suit"],
    ["detail", tealDetail, "Thread work on the teal suit, close up"],
  ]),
  sample("pink-kurti", "Rose Pink Kurti", "Rose pink, with cutwork sleeves.", "kurti", ["kurtis"], [
    ["front", pinkFront, "Woman in a rose pink kurti"],
    ["detail", pinkDetail, "The cutwork cuff of the rose pink kurti"],
  ], { isNew: true }),
  sample("gold-lehenga", "Gold Lehenga", "Gold, patterned all over, with a deep red blouse and veil.", "lehenga", ["lehenga", "bridal"], [
    ["front", goldFront, "Woman in a gold lehenga with a deep red blouse and veil"],
    ["detail", goldDetail, "The pattern of the gold lehenga, close up"],
  ]),
  sample("blue-suit", "Sky Blue Printed Suit", "Light blue with fine printed borders.", "suit", ["ethnic-wear", "salwar-suits"], [
    ["front", blueFront, "Woman in a light blue suit"],
    ["other", blueSide, "The light blue suit from the side"],
    ["detail", blueDetail, "The light blue suit, close up"],
  ]),
  sample("black-suit", "Black Evening Suit", "Black, with cutwork at the hem and a printed dupatta.", "suit", ["festive", "ethnic-wear"], [
    ["front", blackFront, "Woman in a black suit with a long dupatta"],
    ["back", blackBack, "The black suit from behind"],
  ]),
  sample("grey-lehenga", "Silver Grey Lehenga", "Silver grey, with raised flowers and an off-shoulder blouse.", "lehenga", ["lehenga", "festive"], [
    ["front", greyFront, "Woman in a silver grey lehenga"],
    ["detail", greyDetail, "The silver grey lehenga, close up"],
  ]),
  sample("violet-suit", "Violet Embroidered Suit", "Violet, with broad white embroidery down the front.", "suit", ["ethnic-wear", "salwar-suits"], [
    ["front", lilacFront, "Woman in a violet suit with white embroidery"],
    ["other", lilacSide, "The violet suit with its dupatta"],
  ]),
  // Girls' wear is shown with cloth only, never with photographs of children
  sample("girls-bandhani", "Girls’ Bandhani Lehenga", "Magenta bandhani, shown here as cloth.", "lehenga", ["girls", "festive"], [
    ["detail", bandhaniMagenta, "Magenta bandhani cloth"],
    ["other", bandhaniPink, "Pink bandhani cloth"],
  ]),
  sample("girls-tulle", "Girls’ Embroidered Gown", "Sheer tulle with small flowers, shown here as cloth.", "gown", ["girls"], [["detail", tulle, "Sheer tulle embroidered with small flowers"]]),
];
