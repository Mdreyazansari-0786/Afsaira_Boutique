import { createHmac } from "node:crypto";
import { delivered, receive } from "@/lib/server/messages/inbox";
import { logFailure, readRaw, reply, sameSecret } from "@/lib/server/request";
import { channels } from "@/lib/server/services";

/** Meta calls this once, when the webhook is saved, to check that it is ours. */
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  if (query.get("hub.mode") !== "subscribe" || !sameSecret(query.get("hub.verify_token"), channels().whatsapp?.verify)) return reply(403, { code: "refused" });
  return new Response(query.get("hub.challenge") ?? "", { headers: { "Content-Type": "text/plain", "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const way = channels().whatsapp;
  const raw = await readRaw(request, 1_000_000);
  if (!way || raw === null) return reply(401, { code: "refused" });
  const expected = `sha256=${createHmac("sha256", way.appSecret).update(raw).digest("hex")}`;
  if (!sameSecret(request.headers.get("x-hub-signature-256"), expected)) return reply(401, { code: "refused" });
  try {
    type Value = { messages?: Parameters<typeof receive>[0][]; statuses?: Parameters<typeof delivered>[0][]; metadata?: { phone_number_id?: string } };
    const { entry = [] } = JSON.parse(raw) as { entry?: { changes?: { value?: Value }[] }[] };
    for (const { value } of entry.flatMap((one) => one.changes ?? [])) {
      if (value?.metadata?.phone_number_id !== way.phoneId) continue;
      for (const message of value.messages ?? []) await receive(message);
      for (const news of value.statuses ?? []) await delivered(news);
    }
    return reply(200, { ok: true });
  } catch (error) {
    logFailure("WhatsApp news not handled", error);
    return reply(500, { code: "failed" });
  }
}
