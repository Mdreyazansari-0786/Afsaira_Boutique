import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { fromOurWebsite, onError, refuse } from "./http/checks";
import { withContext } from "./http/context";
import { account, payments } from "./routes/account.routes";
import { admin } from "./routes/admin.routes";
import { auth } from "./routes/auth.routes";
import { cron, hooks } from "./routes/hooks.routes";
import { cart, categories, orders, products } from "./routes/shop.routes";
import { gallery, health, ideas, siteInfo } from "./routes/site.routes";
import { contact, stitching, track } from "./routes/stitching.routes";
import { ourWebsites } from "./services/request";
import { env } from "./services/settings";

/** The whole API. docs/API.md lists every address. */
export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.disable("etag");
  // How many proxies of our own host stand in front. Without it, anyone could make up their address.
  app.set("trust proxy", Number(env("TRUST_PROXY") ?? 0));

  app.use(helmet({ contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } }, crossOriginResourcePolicy: { policy: "same-site" } }));
  app.use(cors({ origin: (origin, done) => done(null, Boolean(origin && ourWebsites().includes(origin))), credentials: true, methods: ["GET", "POST", "PUT", "PATCH", "DELETE"], maxAge: 600 }));
  app.use(cookieParser());
  app.use((request, response, next) => withContext(request, response, next));

  // Reading never takes this long. Without an end, a page would wait for minutes when the database does not answer.
  app.use((request, response, next) => {
    if (request.method === "GET" && !request.path.startsWith("/api/cron")) response.setTimeout(20_000, () => { if (!response.headersSent) onError(new Error("ETIMEDOUT"), request, response, next); });
    next();
  });

  // These prove who they are in their own way
  app.use("/api/health", health);
  app.use("/api/hooks", hooks);
  app.use("/api/cron", cron);

  app.use(fromOurWebsite);
  app.use("/api/site", siteInfo);
  app.use("/api/auth", auth);
  app.use("/api/products", products);
  app.use("/api/categories", categories);
  app.use("/api/gallery", gallery);
  app.use("/api/ideas", ideas);
  app.use("/api/cart", cart);
  app.use("/api/orders", orders);
  app.use("/api/payments", payments);
  app.use("/api/stitching", stitching);
  app.use("/api/contact", contact);
  app.use("/api/track", track);
  app.use("/api/account", account);
  app.use("/api/admin", admin);

  app.use(() => refuse(404, "no-route"));
  app.use(onError);
  return app;
}
