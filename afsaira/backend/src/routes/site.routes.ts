import { Router } from "express";
import { reply } from "../http/reply";
import { route } from "../http/route";
import { explain } from "../http/checks";
import { listCategories } from "../services/categories";
import { logFailure } from "../services/request";
import { accountsAreOpen, bookingIsOpen, channels, courierService, database, env, firebaseIsSetUp, isDemo, paymentsMode, users } from "../services/services";
import { findIdea, galleryForVisitors } from "../services/showcase";
import { readSettings } from "../services/site-settings";

/** What every visitor may know about the website: which parts are open, and the words staff wrote for it. */
export const siteInfo = Router();
siteInfo.get("/", route(async () => {
  const [homepage, gallery, booking, areas, store, shop, categories] = await Promise.all([readSettings("homepage"), readSettings("gallery"), readSettings("booking"), readSettings("areas"), readSettings("store"), readSettings("shop"), listCategories()]);
  return reply(200, {
    open: { bookings: bookingIsOpen(), accounts: accountsAreOpen(), payments: paymentsMode(), whatsapp: channels().whatsapp !== null, courier: courierService() !== null },
    demo: isDemo(), settings: { homepage, gallery, booking, areas, store, shop }, categories: categories.filter((category) => category.shown),
  });
}));

export const gallery = Router();
gallery.get("/", route(async () => reply(200, { pictures: await galleryForVisitors() })));
/** The name and picture of one design, for the booking form. */
export const ideas = Router();
ideas.get("/:id", route(async ({ params }) => {
  const id = params.id ?? "";
  const idea = /^[\w-]{1,80}$/.test(id) && firebaseIsSetUp() ? await findIdea(id) : null;
  return reply(200, { idea });
}));

/** Is the server up, and do the database and the sign-in service answer? Says which, never why in detail. */
export const health = Router();
let last: { at: number; database: string; accounts: string; hint?: string } | null = null;
health.get("/", route(async () => {
  if (!firebaseIsSetUp()) return reply(503, { code: "not-set-up", service: "afsaira-backend", database: "not set up", accounts: "not set up", message: "The Firebase settings are missing. Fill in backend/.env: see README.md." });
  // Asked at most every ten seconds, so that this address cannot be used to keep the database busy
  if (!last || Date.now() - last.at > 10_000) {
    const ask = async (work: () => Promise<unknown>) => {
      try {
        await Promise.race([work(), new Promise((_, fail) => setTimeout(() => fail(new Error("ETIMEDOUT")), 8000).unref())]);
        return { state: "connected" };
      } catch (error) {
        logFailure("Health check", error);
        return { state: "no answer", hint: explain(error).message };
      }
    };
    const [db, auth] = await Promise.all([ask(() => database().collection("settings").doc("shop").get()), ask(() => users().listUsers(1))]);
    last = { at: Date.now(), database: db.state, accounts: auth.state, hint: db.hint ?? auth.hint };
  }
  const { database: db, accounts, hint } = last;
  const well = db === "connected" && accounts === "connected";
  return reply(well ? 200 : 503, {
    ...(!well && { code: "not-connected", message: hint ?? "The database or the sign-in service does not answer." }), service: "afsaira-backend", database: db, accounts,
    open: { bookings: bookingIsOpen(), accounts: accountsAreOpen(), payments: paymentsMode(), messages: env("MESSAGES_OPEN") === "true" },
  });
}));
