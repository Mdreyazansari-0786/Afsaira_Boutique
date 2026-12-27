import { profileShape } from "@/lib/orders/schema";
import { saveProfile } from "@/lib/server/orders";
import { logFailure, readCustomerRequest, reply } from "@/lib/server/request";

export async function PUT(request: Request) {
  const read = await readCustomerRequest(request, profileShape);
  if ("refused" in read) return read.refused;
  if (!read.customer.agreed && !read.data.agreed) return reply(422, { code: "invalid", errors: { agreed: "Please confirm this to use your account." } });
  try {
    await saveProfile(read.customer.uid, read.data);
    return reply(200, { ok: true });
  } catch (error) {
    logFailure("Details not saved", error);
    return reply(502, { code: "failed" });
  }
}
