import { answerShape } from "@/lib/orders/schema";
import { answerQuotation, type AnswerResult } from "@/lib/server/orders";
import { logFailure, readCustomerRequest, reply } from "@/lib/server/request";

const status: Record<AnswerResult, number> = { saved: 200, "not-found": 404, unverified: 403, changed: 409, expired: 409 };

export async function POST(request: Request) {
  const read = await readCustomerRequest(request, answerShape);
  if ("refused" in read) return read.refused;
  try {
    const result = await answerQuotation(read.customer, read.data);
    return reply(status[result], result === "saved" ? { ok: true } : { code: result });
  } catch (error) {
    logFailure("Quotation answer not saved", error);
    return reply(502, { code: "failed" });
  }
}
