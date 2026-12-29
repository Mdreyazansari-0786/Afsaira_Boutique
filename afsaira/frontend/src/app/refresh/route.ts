import { revalidateTag } from "next/cache";
import { identify } from "@/lib/api/session";
import type { PublicPart } from "@/lib/api/server";

const parts: PublicPart[] = ["site", "products", "gallery"];

/** After staff change something: the public pages read it again on the next visit, instead of a minute later. */
export async function POST() {
  const { staff } = await identify();
  if (!staff) return Response.json({ ok: false, code: "not-staff" }, { status: 403 });
  for (const part of parts) revalidateTag(part, { expire: 0 });
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
