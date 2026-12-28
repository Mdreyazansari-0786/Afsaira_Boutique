import { showcaseUpload } from "@/lib/admin/shapes";
import { pictureLimits } from "@/lib/enquiry/options";
import { fieldErrors } from "@/lib/orders/schema";
import { identify, may } from "@/lib/server/admin/staff";
import { isPicture } from "@/lib/server/pictures";
import { logFailure, reply, sameSite } from "@/lib/server/request";
import { setPoster } from "@/lib/server/film";
import { addPicture, addToShowcase } from "@/lib/server/showcase";

export const maxDuration = 60;

/** Receives one picture and its words for the gallery, the shop or the homepage. */
export async function POST(request: Request) {
  if (!sameSite(request)) return reply(403, { code: "refused" });
  try {
    const { state, staff } = await identify();
    if (state === "signed-out") return reply(401, { code: "signed-out" });
    if (!staff) return reply(404, { code: "not-found" });
    if (!may(staff, "website")) return reply(403, { code: "not-allowed" });

    if (Number(request.headers.get("content-length") ?? Infinity) > pictureLimits.eachBytes + 20_000) return reply(413, { code: "too-large" });
    let details: unknown;
    let file: FormDataEntryValue | null;
    try {
      const form = await request.formData();
      details = JSON.parse(String(form.get("details")));
      file = form.get("picture");
    } catch {
      return reply(400, { code: "unreadable" });
    }
    const parsed = showcaseUpload.safeParse(details);
    if (!parsed.success) return reply(422, { code: "invalid", errors: fieldErrors(parsed.error) });
    const bytes = file instanceof File ? Buffer.from(await file.arrayBuffer()) : null;
    if (!bytes || !isPicture(bytes)) return reply(422, { code: "invalid", errors: { picture: "Choose a JPG, PNG or WebP picture." } });
    const { data } = parsed;
    const result = data.kind === "poster" ? await setPoster(staff, data, bytes) : data.kind === "picture" ? await addPicture(staff, data, bytes) : await addToShowcase(staff, data, bytes);
    return result === "saved" ? reply(201, { ok: true }) : reply(result === "not-found" ? 404 : 409, { code: result });
  } catch (error) {
    logFailure("Website picture not saved", error);
    return reply(502, { code: "failed" });
  }
}
