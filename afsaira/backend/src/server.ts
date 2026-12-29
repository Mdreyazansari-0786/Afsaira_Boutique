import { createApp } from "./app";
import { withoutRequest } from "./http/context";
import { logFailure, ourWebsites } from "./services/request";
import { runSchedule } from "./services/schedule";
import { accountsAreOpen, bookingIsOpen, env, firebaseIsSetUp } from "./services/services";

const port = Number(env("PORT") ?? 5000);
const EVERY = 5 * 60_000;

const server = createApp().listen(port, (error?: Error) => {
  if (error) {
    const taken = (error as NodeJS.ErrnoException).code === "EADDRINUSE";
    console.error(taken ? `Port ${port} is already in use. Close the other program, or set another PORT in backend/.env (and the same one in frontend/.env.local).` : error.message);
    process.exit(1);
  }
  console.log(`AFSAIRA backend: http://localhost:${port}/api/health`);
  console.log(`  Website allowed to use it: ${ourWebsites().join(", ")}`);
  if (!firebaseIsSetUp()) console.log("  Firebase is not set up. Fill in backend/.env first: see README.md.");
  else console.log(`  Accounts and shop: ${accountsAreOpen() ? "open" : "closed (ACCOUNTS_OPEN)"}. Bookings: ${bookingIsOpen() ? "open" : "closed (ENQUIRIES_OPEN)"}.`);
});

// The scheduled job runs by itself as long as this server runs. On a host that lets it sleep, call /api/cron instead.
const work = () => void withoutRequest(async () => {
  if (firebaseIsSetUp()) await runSchedule();
}).catch((error: unknown) => logFailure("Scheduled job", error));
const timers = env("SCHEDULE") === "off" ? [] : [setTimeout(work, 30_000), setInterval(work, EVERY)];

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    timers.forEach((timer) => clearTimeout(timer));
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5000).unref();
  });
}
