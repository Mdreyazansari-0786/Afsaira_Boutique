import { categories, type CategoryId } from "@/content/categories";
import { availability, inCategory, inStock, piecesLeft, priceNow, type Product } from "./product";

/** Choosing and ordering products in the shop. Runs in the browser; the choices live in the address, so a view can be shared. */

export const sorts = { featured: "Featured", new: "Newest", low: "Price, low to high", high: "Price, high to low" } as const;
export type Sort = keyof typeof sorts;
export type Choices = { search: string; sizes: string[]; sort: Sort; available: boolean };

export function readChoices(params: URLSearchParams): Choices {
  const sort = params.get("sort") ?? "";
  return {
    search: (params.get("q") ?? "").slice(0, 60),
    sizes: (params.get("size") ?? "").split(",").filter(Boolean).slice(0, 12),
    sort: Object.hasOwn(sorts, sort) ? (sort as Sort) : "featured",
    available: params.get("available") === "1",
  };
}
export function writeChoices({ search, sizes, sort, available }: Choices) {
  const params = new URLSearchParams();
  if (search.trim()) params.set("q", search.trim());
  if (sizes.length) params.set("size", sizes.join(","));
  if (sort !== "featured") params.set("sort", sort);
  if (available) params.set("available", "1");
  return params.toString();
}

const plain = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}\s]/gu, "");
const words = (product: Product) =>
  plain([product.name, product.text, product.description, product.fabric, product.garment, ...product.colours.map((c) => c.name), ...product.categories.map((id) => categories[id].name)].join(" "));

/** `products` come newest first, as the server lists them. */
export function choose(products: Product[], { search, sizes, sort, available }: Choices, category: CategoryId | null) {
  const asked = plain(search).split(/\s+/).filter(Boolean);
  const found = products.filter((product) => {
    if (category && !inCategory(product, category)) return false;
    if (available && !inStock(product)) return false;
    if (sizes.length && !sizes.some((size) => product.sizes.includes(size) && (!product.colours.length ? piecesLeft(product, size, null) : product.colours.some((c) => piecesLeft(product, size, c.id))) )) return false;
    const text = asked.length ? words(product) : "";
    // "kurtis" also finds a kurti
    return asked.every((word) => text.includes(word) || (word.length > 4 && word.endsWith("s") && text.includes(word.slice(0, -1))));
  });
  if (sort === "new") return found;
  if (sort === "featured") return [...found].sort((a, b) => Number(b.featured) - Number(a.featured));
  const direction = sort === "low" ? 1 : -1;
  // Pieces without a price come last either way
  return [...found].sort((a, b) => {
    const [x, y] = [priceNow(a), priceNow(b)];
    return x === null || y === null ? Number(x === null) - Number(y === null) : (x - y) * direction;
  });
}

const ORDER = ["XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL", "5XL"];
/** Every size on offer, small to large, then ages and anything else in the order of the alphabet. */
export function sizesOf(products: Product[]) {
  const all = new Set(products.filter((p) => availability(p) !== "sample").flatMap((p) => p.sizes));
  const place = (size: string) => (ORDER.includes(size) ? ORDER.indexOf(size) : ORDER.length);
  return [...all].sort((a, b) => place(a) - place(b) || a.localeCompare(b, "en", { numeric: true }));
}
