import { visitAnswer } from "@/lib/booking/schema";
import { lookupShape } from "@/lib/orders/schema";
import { answerVisit } from "@/lib/server/bookings";
import { withinLimits } from "@/lib/server/rate-limit";
import { logFailure, readRequest, reply, visitor } from "@/lib/server/request";
import { z } from "@/lib/zod";

const shape = z.strictObject({ who: lookupShape, answer: visitAnswer });

/** The same without an account: the reference and the mobile number together show whose appointment it is. */
export async function POST(request: Request) {
  const read = await readRequest(request, shape);
  if ("refused" in read) return read.refused;
  const { who, answer } = read.data;
  try {
    // Counted together with looking an order up, so that nobody can try out numbers here either
    if (!(await withinLimits("track", visitor(request), 20, 1000))) return reply(429, { code: "too-many" });
    const result = await answerVisit(answer, (doc, enquiry) => doc.get("reference") === who.reference && enquiry?.get("customer.phone") === who.phone);
    return result === "saved" ? reply(200, { ok: true }) : reply(result === "not-found" ? 404 : 409, { code: result });
  } catch (error) {
    logFailure("Appointment not changed", error);
    return reply(502, { code: "failed" });
  }
}
