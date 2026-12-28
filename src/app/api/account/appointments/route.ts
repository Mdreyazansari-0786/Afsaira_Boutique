import { visitAnswer } from "@/lib/booking/schema";
import { answerVisit } from "@/lib/server/bookings";
import { logFailure, readCustomerRequest, reply } from "@/lib/server/request";

/** A signed-in customer accepts a proposed time, asks for another, or cancels. */
export async function POST(request: Request) {
  const read = await readCustomerRequest(request, visitAnswer);
  if ("refused" in read) return read.refused;
  try {
    const result = await answerVisit(read.data, (doc) => doc.get("customerUid") === read.customer.uid);
    return result === "saved" ? reply(200, { ok: true }) : reply(result === "not-found" ? 404 : 409, { code: result });
  } catch (error) {
    logFailure("Appointment not changed", error);
    return reply(502, { code: "failed" });
  }
}
