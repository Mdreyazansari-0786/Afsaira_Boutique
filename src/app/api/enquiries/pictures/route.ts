import { after } from "next/server";
import { z } from "@/lib/zod";
import { pictureLimits } from "@/lib/enquiry/options";
import { UUID } from "@/lib/enquiry/schema";
import { isPicture } from "@/lib/server/pictures";
import { withinLimits } from "@/lib/server/rate-limit";
import { logFailure, readForm, readJson, reply, sameSite, visitor } from "@/lib/server/request";
import { bookingIsOpen } from "@/lib/server/services";
import { givePermit, permitId, spendPermit } from "@/lib/server/upload-permit";
import { clearOldUploads, keepUpload, removeUpload } from "@/lib/server/uploads";

export const maxDuration = 60;

/** Asked for once the customer has agreed, before the first picture. */
export async function PUT(request: Request) {
  if (!sameSite(request)) return reply(403, { code: "refused" });
  if (!bookingIsOpen()) return reply(503, { code: "closed" });
  if (!z.strictObject({ consent: z.literal(true) }).safeParse(await readJson(request)).success) return reply(422, { code: "no-consent" });
  try {
    if (!(await withinLimits("permit", visitor(request), 30, 600))) return reply(429, { code: "too-many" });
    await givePermit();
    return reply(200, { ok: true });
  } catch (error) {
    logFailure("Upload permit not given", error);
    return reply(502, { code: "not-saved" });
  }
}

/**
 * Receives one reference picture. The browser never talks to the picture
 * storage or sees its keys: the picture comes here, is checked, and is stored
 * privately. "Uploaded" is said only after both storage and database confirm it.
 */
export async function POST(request: Request) {
  if (!sameSite(request)) return reply(403, { code: "refused" });
  if (!bookingIsOpen()) return reply(503, { code: "closed" });
  if (!(await permitId())) return reply(401, { code: "no-permit" });
  try {
    const form = await readForm(request, pictureLimits.eachBytes + 20_000);
    if (form === "too-large") return reply(413, { code: "too-large" });
    const [id, file] = [form?.get("id"), form?.get("picture")];
    if (typeof id !== "string" || !UUID.test(id) || !(file instanceof File)) return reply(400, { code: "unreadable" });
    const bytes = Buffer.from(await file.arrayBuffer());
    if (bytes.length > pictureLimits.eachBytes) return reply(413, { code: "too-large" });
    if (!isPicture(bytes)) return reply(422, { code: "bad-picture" });
    if (!(await withinLimits("picture", visitor(request), 40, 600))) return reply(429, { code: "too-many" });
    const allowed = await spendPermit();
    if (typeof allowed === "string") return reply(allowed === "no-permit" ? 401 : 429, { code: allowed });
    if ((await keepUpload(id, bytes, allowed.permit)) === "used") return reply(409, { code: "used" });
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
    const permit = await permitId();
    return permit && (await removeUpload(body.data.id, permit)) ? reply(200, { ok: true }) : reply(404, { code: "not-found" });
  } catch (error) {
    logFailure("Picture not deleted yet", error);
    return reply(502, { code: "failed" });
  }
}
