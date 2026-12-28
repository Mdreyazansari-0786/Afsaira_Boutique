import { questionShape } from "@/lib/booking/schema";
import { fieldErrors } from "@/lib/orders/schema";
import { saveQuestion } from "@/lib/server/questions";
import { withinLimits } from "@/lib/server/rate-limit";
import { logFailure, readJson, reply, sameSite, visitor } from "@/lib/server/request";
import { bookingIsOpen } from "@/lib/server/services";
import { getCustomer } from "@/lib/server/session";

/** Receives a question from the contact page. */
export async function POST(request: Request) {
  if (!sameSite(request)) return reply(403, { code: "refused" });
  if (!bookingIsOpen()) return reply(503, { code: "closed" });
  const body = questionShape.safeParse(await readJson(request));
  if (!body.success) return reply(422, { code: "invalid", errors: fieldErrors(body.error) });
  try {
    if (!(await withinLimits("question", visitor(request), 5, 100))) return reply(429, { code: "too-many" });
    await saveQuestion(body.data, (await getCustomer())?.uid ?? null);
    return reply(201, { ok: true });
  } catch (error) {
    logFailure("Question not saved", error);
    return reply(502, { code: "failed" });
  }
}
