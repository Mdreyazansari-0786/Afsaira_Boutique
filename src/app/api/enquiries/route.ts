import { after } from "next/server";
import { z } from "@/lib/zod";
import { readEnquiry, UUID } from "@/lib/enquiry/schema";
import { saveEnquiry } from "@/lib/server/enquiries";
import { clearSomeExpired } from "@/lib/server/expired";
import { logFailure, readJson, reply, sameSite, visitor } from "@/lib/server/request";
import { bookingIsOpen } from "@/lib/server/services";
import { getCustomer } from "@/lib/server/session";
import { permitId } from "@/lib/server/upload-permit";

export const maxDuration = 60;

const shape = z.strictObject({
  id: z.string().regex(UUID),
  /** A hidden field that people never see. Automated senders fill it in. */
  company: z.literal(""),
  answers: z.unknown(),
});

/** Receives an enquiry. A reference is returned only once the database has confirmed that it is saved. */
export async function POST(request: Request) {
  if (!sameSite(request)) return reply(403, { code: "refused" });
  if (!bookingIsOpen()) return reply(503, { code: "closed" });
  const body = shape.safeParse(await readJson(request, 20_000));
  if (!body.success) return reply(400, { code: "unreadable" });

  const result = readEnquiry(body.data.answers);
  if (!result.ok) return reply(422, { code: "invalid", errors: result.errors });

  try {
    // Someone who is signed in finds the enquiry in their account
    const customer = await getCustomer();
    const outcome = await saveEnquiry(body.data.id, result.enquiry, result.pictures, visitor(request), customer?.uid ?? null, await permitId());
    after(clearSomeExpired);
    if (outcome.status === "too-many") return reply(429, { code: "too-many" });
    if (outcome.status === "missing-pictures") return reply(409, { code: "missing-pictures", pictures: outcome.pictures });
    return reply(outcome.status === "saved" ? 201 : 200, { reference: outcome.reference, inAccount: customer !== null && outcome.customerUid === customer.uid });
  } catch (error) {
    logFailure("Enquiry not saved", error);
    return reply(502, { code: "not-saved" });
  }
}
