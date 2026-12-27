import { replyShape } from "@/lib/orders/schema";
import { answerQuestion } from "@/lib/server/orders";
import { logFailure, readCustomerRequest, reply } from "@/lib/server/request";

/** The customer's answer to a question from AFSAIRA. */
export async function POST(request: Request) {
  const read = await readCustomerRequest(request, replyShape);
  if ("refused" in read) return read.refused;
  try {
    const result = await answerQuestion(read.customer, read.data);
    return result === "saved" ? reply(200, { ok: true }) : reply(result === "not-found" ? 404 : 409, { code: result });
  } catch (error) {
    logFailure("Answer not saved", error);
    return reply(502, { code: "failed" });
  }
}
