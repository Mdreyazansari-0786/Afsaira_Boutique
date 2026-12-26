import { lookupShape } from "@/lib/orders/schema";
import { trackOrder } from "@/lib/server/orders";
import { withinLimits } from "@/lib/server/rate-limit";
import { logFailure, readRequest, reply, visitor } from "@/lib/server/request";

export async function POST(request: Request) {
  const read = await readRequest(request, lookupShape);
  if ("refused" in read) return read.refused;
  try {
    if (!(await withinLimits("track", visitor(request), 20, 1000))) return reply(429, { code: "too-many" });
    const tracking = await trackOrder(read.data.reference, read.data.phone);
    return tracking ? reply(200, { tracking }) : reply(404, { code: "not-found" });
  } catch (error) {
    logFailure("Tracking not available", error);
    return reply(502, { code: "failed" });
  }
}
