import { z } from "@/lib/zod";
import { setWhatsApp } from "@/lib/server/orders";
import { logFailure, readCustomerRequest, reply } from "@/lib/server/request";
import { channels } from "@/lib/server/services";

const shape = z.strictObject({ enquiry: z.string().regex(/^[\w-]{1,64}$/), on: z.boolean() });

export async function POST(request: Request) {
  const read = await readCustomerRequest(request, shape);
  if ("refused" in read) return read.refused;
  const { customer, data } = read;
  // Turning them off always works, also while messages are switched off
  if (data.on && !channels().whatsapp) return reply(503, { code: "closed" });
  try {
    const done = await setWhatsApp(data.enquiry, data.on, (enquiry) => enquiry.get("customerUid") === customer.uid);
    return done ? reply(200, { ok: true }) : reply(404, { code: "not-found" });
  } catch (error) {
    logFailure("WhatsApp choice not saved", error);
    return reply(502, { code: "failed" });
  }
}
