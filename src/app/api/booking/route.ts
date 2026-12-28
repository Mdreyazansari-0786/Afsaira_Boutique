import { after } from "next/server";
import { readBooking } from "@/lib/booking/schema";
import { isVisitType } from "@/lib/booking/slots";
import { UUID } from "@/lib/enquiry/schema";
import { freeTimes } from "@/lib/server/bookings";
import { saveBooking } from "@/lib/server/enquiries";
import { clearSomeExpired } from "@/lib/server/expired";
import { withinLimits } from "@/lib/server/rate-limit";
import { logFailure, readJson, reply, sameSite, visitor } from "@/lib/server/request";
import { bookingIsOpen } from "@/lib/server/services";
import { getCustomer } from "@/lib/server/session";
import { permitId } from "@/lib/server/upload-permit";
import { z } from "@/lib/zod";

export const maxDuration = 60;

/** The days and times that are free now. */
export async function GET(request: Request) {
  const type = new URL(request.url).searchParams.get("type");
  if (!isVisitType(type)) return reply(400, { code: "unreadable" });
  if (!bookingIsOpen()) return reply(503, { code: "closed" });
  try {
    if (!(await withinLimits("slots", visitor(request), 200, 8000))) return reply(429, { code: "too-many" });
    return reply(200, { days: await freeTimes(type) });
  } catch (error) {
    logFailure("Times not read", error);
    return reply(502, { code: "failed" });
  }
}

const shape = z.strictObject({
  id: z.string().regex(UUID),
  /** A hidden field that people never see. Automated senders fill it in. */
  company: z.literal(""),
  answers: z.unknown(),
});

/** Receives a booking request. A reference is returned only once the database has confirmed that it is saved. */
export async function POST(request: Request) {
  if (!sameSite(request)) return reply(403, { code: "refused" });
  if (!bookingIsOpen()) return reply(503, { code: "closed" });
  const body = shape.safeParse(await readJson(request, 20_000));
  if (!body.success) return reply(400, { code: "unreadable" });

  const result = readBooking(body.data.answers);
  if (!result.ok) return reply(422, { code: "invalid", errors: result.errors });
  try {
    // Someone who is signed in finds the booking in their account
    const customer = await getCustomer();
    const outcome = await saveBooking(body.data.id, result, visitor(request), customer?.uid ?? null, await permitId());
    after(clearSomeExpired);
    if (outcome.status === "too-many") return reply(429, { code: "too-many" });
    if (outcome.status === "slot-taken") return reply(409, { code: "slot-taken" });
    if (outcome.status === "outside-area") return reply(422, { code: "invalid", errors: { pincode: "We do not make home visits to this PIN code yet. You are welcome at the store." } });
    if (outcome.status === "missing-pictures") return reply(409, { code: "missing-pictures", pictures: outcome.pictures });
    return reply(outcome.status === "saved" ? 201 : 200, { reference: outcome.reference, inAccount: customer !== null && outcome.customerUid === customer.uid });
  } catch (error) {
    logFailure("Booking not saved", error);
    return reply(502, { code: "not-saved" });
  }
}
