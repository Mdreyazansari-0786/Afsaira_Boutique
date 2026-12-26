import { lookupShape } from "@/lib/orders/schema";
import { claimEnquiry } from "@/lib/server/orders";
import { withinLimits } from "@/lib/server/rate-limit";
import { logFailure, readCustomerRequest, reply } from "@/lib/server/request";

export async function POST(request: Request) {
  const read = await readCustomerRequest(request, lookupShape);
  if ("refused" in read) return read.refused;
  try {
    if (!(await withinLimits("claim", read.customer.uid, 10, 300))) return reply(429, { code: "too-many" });
    const id = await claimEnquiry(read.customer.uid, read.data.reference, read.data.phone);
    // One answer for every miss, so nobody learns which references exist
    return id ? reply(200, { id }) : reply(404, { code: "not-found" });
  } catch (error) {
    logFailure("Enquiry not added to account", error);
    return reply(502, { code: "failed" });
  }
}
