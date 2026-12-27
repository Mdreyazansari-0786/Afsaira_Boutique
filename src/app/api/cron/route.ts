import { sendDue } from "@/lib/server/messages/send";
import { checkParcels } from "@/lib/server/parcels";
import { checkOpenPayments } from "@/lib/server/payments";
import { logFailure, reply, sameSecret } from "@/lib/server/request";
import { clearOldUploads } from "@/lib/server/uploads";
import { database, env, firebaseIsSetUp } from "@/lib/server/services";

export const maxDuration = 60;

/**
 * The scheduled job. Your host calls it every few minutes with the header
 * "Authorization: Bearer <CRON_SECRET>". It sends waiting messages and asks about
 * payments and parcels whose news never reached us, and deletes pictures whose
 * enquiry was never sent. Running it twice is harmless.
 */
export async function GET(request: Request) {
  const given = request.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!sameSecret(given, env("CRON_SECRET"))) return reply(401, { code: "refused" });
  if (!firebaseIsSetUp()) return reply(503, { code: "closed" });
  const run = (name: string, work: () => Promise<number>) => work().catch((error: unknown) => (logFailure(`${name} not checked`, error), null));
  const [payments, parcels, pictures] = await Promise.all([
    run("Payments", checkOpenPayments), run("Parcels", checkParcels), run("Old pictures", () => clearOldUploads()),
  ]);
  // Last, so that it also sends the messages made just now
  const messages = await run("Messages", () => sendDue(50));
  await run("Schedule", async () => (await database().collection("settings").doc("schedule").set({ lastRun: new Date() }), 0));
  const ok = payments !== null && parcels !== null && pictures !== null && messages !== null;
  return reply(ok ? 200 : 500, { ok, payments, parcels, pictures, messages });
}
