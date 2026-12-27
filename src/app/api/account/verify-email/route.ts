import { z } from "@/lib/zod";
import { withinLimits } from "@/lib/server/rate-limit";
import { logFailure, readCustomerRequest, reply } from "@/lib/server/request";
import { identityToolkit, users } from "@/lib/server/services";

/** Asks Firebase to send its confirmation email again. */
export async function POST(request: Request) {
  const read = await readCustomerRequest(request, z.strictObject({}));
  if ("refused" in read) return read.refused;
  if (read.customer.emailVerified) return reply(200, { verified: true });
  try {
    if (!(await withinLimits("verify", read.customer.uid, 3, 200))) return reply(429, { code: "too-many" });
    const token = await users().createCustomToken(read.customer.uid);
    const { idToken } = await identityToolkit("signInWithCustomToken", { token, returnSecureToken: true });
    await identityToolkit("sendOobCode", { requestType: "VERIFY_EMAIL", idToken });
    return reply(200, { ok: true });
  } catch (error) {
    logFailure("Confirmation email not sent", error);
    return reply(502, { code: "failed" });
  }
}
