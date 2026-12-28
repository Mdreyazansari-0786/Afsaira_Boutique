import { clearExpired } from "@/lib/server/expired";
import { sendDue } from "@/lib/server/messages/send";
import { checkParcels } from "@/lib/server/parcels";
import { checkOpenPayments } from "@/lib/server/payments";
import { checkRefunds } from "@/lib/server/refunds";
import { logFailure, reply, sameSecret } from "@/lib/server/request";
import { freeUnpaid } from "@/lib/server/shop";
import { clearOldUploads } from "@/lib/server/uploads";
import { database, env, firebaseIsSetUp } from "@/lib/server/services";

export const maxDuration = 60;

/**
 * The scheduled job. Your host calls it every few minutes with the header
 * "Authorization: Bearer <CRON_SECRET>". It sends waiting messages and asks about
 * payments, refunds and parcels whose news never reached us, frees pieces that nobody paid for, and deletes pictures whose
 * enquiry was never sent and records whose time is over. Running it twice is harmless.
 */
export async function GET(request: Request) {
  const given = request.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!sameSecret(given, env("CRON_SECRET"))) return reply(401, { code: "refused" });
  if (!firebaseIsSetUp()) return reply(503, { code: "closed" });
  const run = (name: string, work: () => Promise<number>) => work().catch((error: unknown) => (logFailure(`${name} not checked`, error), null));
  const [payments, refunds, parcels, unpaid, pictures, expired] = await Promise.all([
    run("Payments", checkOpenPayments), run("Refunds", checkRefunds), run("Parcels", checkParcels), run("Unpaid orders", () => freeUnpaid()), run("Old pictures", () => clearOldUploads()), run("Expired records", () => clearExpired()),
  ]);
  // Last, so that it also sends the messages made just now
  const messages = await run("Messages", () => sendDue(50));
  await run("Schedule", async () => (await database().collection("settings").doc("schedule").set({ lastRun: new Date() }), 0));
  const ok = payments !== null && refunds !== null && parcels !== null && unpaid !== null && pictures !== null && expired !== null && messages !== null;
  return reply(ok ? 200 : 500, { ok, payments, refunds, parcels, unpaid, pictures, expired, messages });
}
