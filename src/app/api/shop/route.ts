import { z } from "@/lib/zod";
import { MOST_LINES } from "@/lib/shop/bag";
import { withinLimits } from "@/lib/server/rate-limit";
import { logFailure, readJson, reply, sameSite, visitor } from "@/lib/server/request";
import { firebaseIsSetUp } from "@/lib/server/services";
import { lookUp, shopTerms } from "@/lib/server/shop";

const shape = z.strictObject({ products: z.array(z.string().regex(/^[\w-]{1,64}$/)).max(Math.max(60, MOST_LINES)) });

/** What the pieces in a bag or wishlist cost now, how many are left, and how they can be paid. */
export async function POST(request: Request) {
  if (!sameSite(request)) return reply(403, { code: "refused" });
  const body = shape.safeParse(await readJson(request));
  if (!body.success) return reply(400, { code: "unreadable" });
  if (!firebaseIsSetUp()) return reply(503, { code: "closed" });
  try {
    if (!(await withinLimits("shop-look", visitor(request), 600, 20_000))) return reply(429, { code: "too-many" });
    const [products, terms] = await Promise.all([lookUp([...new Set(body.data.products)]), shopTerms()]);
    return reply(200, { products, terms });
  } catch (error) {
    logFailure("Shop not read", error);
    return reply(502, { code: "failed" });
  }
}
