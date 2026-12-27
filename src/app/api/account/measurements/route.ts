import { z } from "@/lib/zod";
import { deleteMeasurements } from "@/lib/server/measurements";
import { logFailure, readCustomerRequest, reply } from "@/lib/server/request";

export async function DELETE(request: Request) {
  const read = await readCustomerRequest(request, z.strictObject({ id: z.string().regex(/^[\w-]{1,80}$/) }));
  if ("refused" in read) return read.refused;
  try {
    return (await deleteMeasurements(read.customer.uid, read.data.id)) ? reply(200, { ok: true }) : reply(404, { code: "not-found" });
  } catch (error) {
    logFailure("Measurements not deleted", error);
    return reply(502, { code: "failed" });
  }
}
