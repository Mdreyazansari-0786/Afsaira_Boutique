import { after } from "next/server";
import { z } from "zod";
import { pictureLimits } from "@/lib/enquiry/options";
import { UUID } from "@/lib/enquiry/schema";
import { isPicture } from "@/lib/server/pictures";
import { withinLimits } from "@/lib/server/rate-limit";
import { logFailure, readForm, readJson, reply, sameSite, visitor } from "@/lib/server/request";
import { bookingIsOpen } from "@/lib/server/services";
import { clearOldUploads, keepUpload, removeUpload } from "@/lib/server/uploads";

export const maxDuration = 60;

/**
 * Receives one reference picture. The browser never talks to the picture
 * storage or sees its keys: the picture comes here, is checked, and is stored
 * privately. "Uploaded" is said only after both storage and database confirm it.
 */
export async function POST(request: Request) {
  if (!sameSite(request)) return reply(403, { code: "refused" });
  if (!bookingIsOpen()) return reply(503, { code: "closed" });
  try {
    const form = await readForm(request, pictureLimits.eachBytes + 20_000);
    if (form === "too-large") return reply(413, { code: "too-large" });
    const [id, file] = [form?.get("id"), form?.get("picture")];
    if (typeof id !== "string" || !UUID.test(id) || !(file instanceof File)) return reply(400, { code: "unreadable" });
    if (form?.get("consent") !== "yes") return reply(422, { code: "no-consent" });
    const bytes = Buffer.from(await file.arrayBuffer());
    if (bytes.length > pictureLimits.eachBytes) return reply(413, { code: "too-large" });
    if (!isPicture(bytes)) return reply(422, { code: "bad-picture" });
    if (!(await withinLimits("picture", visitor(request), 40, 600))) return reply(429, { code: "too-many" });
    if ((await keepUpload(id, bytes)) === "used") return reply(409, { code: "used" });
    // The scheduled job does this too. Doing it here keeps the promise even if that job stops
    after(() => clearOldUploads(5).catch((error: unknown) => logFailure("Old pictures not deleted", error)));
    return reply(201, { id });
  } catch (error) {
    logFailure("Picture not stored", error);
    return reply(502, { code: "not-saved" });
  }
}

/** Takes back a picture that has not been sent with an enquiry. */
export async function DELETE(request: Request) {
  if (!sameSite(request)) return reply(403, { code: "refused" });
  if (!bookingIsOpen()) return reply(503, { code: "closed" });
  const body = z.strictObject({ id: z.string().regex(UUID) }).safeParse(await readJson(request));
  if (!body.success) return reply(400, { code: "unreadable" });
  try {
    return (await removeUpload(body.data.id)) ? reply(200, { ok: true }) : reply(404, { code: "not-found" });
  } catch (error) {
    logFailure("Picture not deleted yet", error);
    return reply(502, { code: "failed" });
  }
}
