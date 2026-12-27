import { z } from "@/lib/zod";
import { appointmentShape } from "@/lib/orders/schema";
import { cancelAppointment, requestAppointment } from "@/lib/server/orders";
import { logFailure, readCustomerRequest, reply } from "@/lib/server/request";

export async function POST(request: Request) {
  const read = await readCustomerRequest(request, appointmentShape);
  if ("refused" in read) return read.refused;
  try {
    return (await requestAppointment(read.customer, read.data)) ? reply(201, { ok: true }) : reply(409, { code: "too-many-open" });
  } catch (error) {
    logFailure("Appointment not saved", error);
    return reply(502, { code: "failed" });
  }
}

export async function DELETE(request: Request) {
  const read = await readCustomerRequest(request, z.strictObject({ id: z.string().regex(/^[\w-]{1,64}$/) }));
  if ("refused" in read) return read.refused;
  try {
    return (await cancelAppointment(read.customer.uid, read.data.id)) ? reply(200, { ok: true }) : reply(404, { code: "not-found" });
  } catch (error) {
    logFailure("Appointment not cancelled", error);
    return reply(502, { code: "failed" });
  }
}
