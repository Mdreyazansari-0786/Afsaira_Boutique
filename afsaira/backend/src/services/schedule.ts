import { clearExpired } from "./expired";
import { sendDue } from "./messages/send";
import { checkParcels } from "./parcels";
import { checkOpenPayments } from "./payments";
import { checkRefunds } from "./refunds";
import { logFailure } from "./request";
import { database } from "./services";
import { freeUnpaid } from "./shop";
import { clearOldUploads } from "./uploads";

/**
 * The scheduled job. It sends waiting messages, asks about payments, refunds and
 * parcels whose news never reached us, frees pieces that nobody paid for, and
 * deletes pictures whose request was never sent and records whose time is over.
 * Running it twice is harmless.
 */
export async function runSchedule() {
  const run = (name: string, work: () => Promise<number>) => work().catch((error: unknown) => (logFailure(`${name} not checked`, error), null));
  const [payments, refunds, parcels, unpaid, pictures, expired] = await Promise.all([
    run("Payments", checkOpenPayments), run("Refunds", checkRefunds), run("Parcels", checkParcels), run("Unpaid orders", () => freeUnpaid()), run("Old pictures", () => clearOldUploads()), run("Expired records", () => clearExpired()),
  ]);
  // Last, so that it also sends the messages made just now
  const messages = await run("Messages", () => sendDue(50));
  await run("Schedule", async () => (await database().collection("settings").doc("schedule").set({ lastRun: new Date() }), 0));
  const counts = { payments, refunds, parcels, unpaid, pictures, expired, messages };
  return { ok: Object.values(counts).every((count) => count !== null), ...counts };
}
