// Stand-ins on this computer for Razorpay, Resend, WhatsApp, Shiprocket and n8n.
// They follow each service's published rules, keep what they were sent in
// memory, and never talk to the real ones. No money, message or parcel moves.
import { createHmac, generateKeyPairSync, randomBytes } from "node:crypto";
import { createServer } from "node:http";

export const razorpay = { key: "rzp_test_standin", secret: "standin-secret", hook: "standin-webhook-secret" };
const shiprocket = { email: "api@example.com", password: "standin-password", token: "standin-token", hook: "standin-parcel-key" };
export const whatsapp = { token: "standin-whatsapp", phoneId: "100200300", appSecret: "standin-app-secret", verify: "standin-verify" };
export const n8nSecret = "standin-n8n";
export const cronSecret = "standin-cron-secret";

/** A key made up on the spot and worth nothing. With it the server asks the emulator over http, just as it asks the real database over https. */
export const throwawayKey = () => ({
  NODE_OPTIONS: `--import ${new URL("emulator-key.mjs", import.meta.url)}`,
  FIREBASE_CLIENT_EMAIL: "nobody@demo-afsaira.iam.gserviceaccount.com",
  FIREBASE_PRIVATE_KEY: generateKeyPairSync("rsa", { modulusLength: 2048, privateKeyEncoding: { type: "pkcs8", format: "pem" }, publicKeyEncoding: { type: "spki", format: "pem" } }).privateKey.replaceAll("\n", "\\n"),
});

/** The website's settings for using the stand-ins. They count only with a "demo-" project. */
export const serviceEnv = (port) => {
  const at = `http://localhost:${port}`;
  return {
    PAYMENTS_OPEN: "test", RAZORPAY_KEY_ID: razorpay.key, RAZORPAY_KEY_SECRET: razorpay.secret, RAZORPAY_WEBHOOK_SECRET: razorpay.hook, RAZORPAY_API: `${at}/razorpay`, RAZORPAY_SCRIPT: `${at}/checkout.js`,
    MESSAGES_OPEN: "true", RESEND_API_KEY: "standin-email", EMAIL_FROM: "AFSAIRA <hello@example.com>", STAFF_ALERT_EMAILS: "alerts@example.com", RESEND_API: `${at}/resend`,
    WHATSAPP_TOKEN: whatsapp.token, WHATSAPP_PHONE_ID: whatsapp.phoneId, WHATSAPP_APP_SECRET: whatsapp.appSecret, WHATSAPP_VERIFY_TOKEN: whatsapp.verify, WHATSAPP_API: `${at}/whatsapp`,
    N8N_WEBHOOK_URL: `${at}/n8n`, N8N_WEBHOOK_SECRET: n8nSecret,
    COURIER_OPEN: "true", SHIPROCKET_EMAIL: shiprocket.email, SHIPROCKET_PASSWORD: shiprocket.password, SHIPROCKET_PICKUP_NAME: "Studio", SHIPROCKET_PICKUP_PIN: "110025", SHIPROCKET_WEBHOOK_KEY: shiprocket.hook, SHIPROCKET_API: `${at}/shiprocket`,
    CRON_SECRET: cronSecret,
  };
};

export const signed = (text, secret) => createHmac("sha256", secret).update(text).digest("hex");
const id = (prefix) => prefix + randomBytes(8).toString("hex").slice(0, 14);
const now = () => Math.floor(Date.now() / 1000);

/** What the customer sees in place of Razorpay's window. It says what it is. */
const checkoutScript = (at) => `window.Razorpay = class {
  constructor(options) { this.options = options; }
  open() {
    const o = this.options, d = document.createElement("dialog");
    d.setAttribute("aria-label", "Practice payment"); d.style.cssText = "margin:auto;max-width:24rem;padding:2rem;border:2px dashed #551D31;background:#fff;color:#211916;font:16px/1.5 sans-serif";
    d.innerHTML = "<p style='font-size:1.4rem;margin:0 0 .5rem'>Practice payment</p><p>This stands in for Razorpay on this computer. No money moves.</p><p><b>\\u20B9" + (o.amount / 100).toLocaleString("en-IN") + "</b><br>" + o.description + "</p><p style='display:grid;gap:.6rem'><button data-do=pay>Pay</button><button data-do=slow>Pay, but the bank is slow</button><button data-do=fail>Payment fails</button><button data-do=close>Close</button></p>";
    d.querySelectorAll("button").forEach((b) => { b.style.cssText = "padding:.7rem;border:1px solid #551D31;background:#fff;cursor:pointer;font:inherit"; b.onclick = async () => {
      const what = b.dataset.do; let answer = null;
      if (what !== "close") answer = await (await fetch("${at}/customer?order=" + o.order_id + "&what=" + what, { method: "POST" })).json();
      d.close(); d.remove();
      if (answer && answer.razorpay_signature) o.handler(answer); else o.modal.ondismiss();
    }; });
    d.addEventListener("cancel", (e) => e.preventDefault()); document.body.append(d); d.showModal();
  }
};`;

export async function startServices(port) {
  const world = {
    orders: new Map(), payments: new Map(), refunds: new Map(), emails: [], whatsapps: [], events: [], parcels: new Map(), byAwb: new Map(), calls: [],
    /** Put a name here to make that part fail: a number answers with it, "cut" breaks the line after doing the work. */
    trouble: {}, wallet: 5000, courierRate: 92.5, server: null,
  };
  const at = `http://localhost:${port}`;

  /** What a customer does in Razorpay's window. */
  world.customer = (orderId, what = "pay") => {
    const order = world.orders.get(orderId);
    if (!order || order.status === "paid") return {};
    const status = { pay: "captured", slow: "authorized", fail: "failed" }[what];
    const payment = { id: id("pay_"), entity: "payment", order_id: orderId, amount: order.amount, currency: "INR", status, captured: status === "captured", created_at: now(), email: "x@example.com", contact: "+919000000000", method: "card", card: { last4: "4242", name: "Card Holder", network: "Visa" } };
    world.payments.set(payment.id, payment);
    if (status === "captured") order.status = "paid";
    return status === "failed" ? {} : { razorpay_payment_id: payment.id, razorpay_order_id: orderId, razorpay_signature: signed(`${orderId}|${payment.id}`, razorpay.secret) };
  };

  /** What somebody at AFSAIRA does in the Razorpay dashboard. */
  world.refund = (payment, amount, status = "processed") => {
    const refund = { id: id("rfnd_"), entity: "refund", payment_id: payment, amount, currency: "INR", status, created_at: now() };
    world.refunds.set(refund.id, refund);
    return refund;
  };

  world.server = createServer(async (request, response) => {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    const text = Buffer.concat(chunks).toString();
    const body = text ? JSON.parse(text) : {};
    const url = new URL(request.url, at);
    const [, service, ...rest] = url.pathname.split("/");
    const path = `/${rest.join("/")}`;
    const { authorization } = request.headers;
    const send = (status, value, type = "application/json") =>
      response.writeHead(status, { "Content-Type": type, "Access-Control-Allow-Origin": "*" }).end(type === "application/json" ? JSON.stringify(value) : value);
    const { trouble } = world;
    if (typeof trouble[service] === "number") return send(trouble[service], { message: "Stand-in trouble", error: { message: "Stand-in trouble", description: "Stand-in trouble" } });

    if (service === "checkout.js") return send(200, checkoutScript(at), "text/javascript");
    if (service === "customer") return send(200, world.customer(url.searchParams.get("order"), url.searchParams.get("what")));
    if (service === "label") return send(200, "Practice label", "text/plain");

    if (service === "razorpay") {
      if (authorization !== `Basic ${Buffer.from(`${razorpay.key}:${razorpay.secret}`).toString("base64")}`) return send(401, { error: { description: "Authentication failed" } });
      if (path === "/v1/orders") {
        if (!Number.isInteger(body.amount) || body.amount < 100 || body.currency !== "INR") return send(400, { error: { description: "Bad amount" } });
        const order = { id: id("order_"), ...body, status: "created" };
        world.orders.set(order.id, order);
        return send(200, order);
      }
      const [, , kind, one, action] = path.split("/");
      if (kind === "orders" && action === "payments") {
        const items = [...world.payments.values()].filter((p) => p.order_id === one);
        return send(200, { entity: "collection", count: items.length, items });
      }
      if (kind === "refunds") return world.refunds.has(one) ? send(200, world.refunds.get(one)) : send(400, { error: { description: "The id provided does not exist" } });
      if (kind === "payments" && action === "refunds") {
        const items = [...world.refunds.values()].filter((r) => r.payment_id === one);
        return send(200, { entity: "collection", count: items.length, items });
      }
      const payment = world.payments.get(one);
      if (!payment) return send(400, { error: { description: "The id provided does not exist" } });
      if (action === "capture") {
        if (payment.status !== "authorized" || trouble.capture) return send(400, { error: { description: "This payment cannot be captured now" } });
        if (body.amount !== payment.amount) return send(400, { error: { description: "Amount is not the same" } });
        Object.assign(payment, { status: "captured", captured: true });
        world.orders.get(payment.order_id).status = "paid";
      }
      return send(200, payment);
    }

    if (service === "resend") {
      if (authorization !== "Bearer standin-email") return send(401, { message: "API key is invalid" });
      const key = request.headers["idempotency-key"];
      const before = world.emails.find((e) => e.key === key);
      if (!before) world.emails.push({ ...body, key, id: id("email_") });
      if (trouble.email === "cut") return response.destroy();
      return send(200, { id: (before ?? world.emails.at(-1)).id });
    }

    if (service === "whatsapp") {
      if (authorization !== `Bearer ${whatsapp.token}` || path !== `/v26.0/${whatsapp.phoneId}/messages`) return send(401, { error: { message: "Invalid token" } });
      const message = { ...body, id: id("wamid.") };
      world.whatsapps.push(message);
      if (trouble.message === "cut") return response.destroy();
      return send(200, { messaging_product: "whatsapp", messages: [{ id: message.id }] });
    }

    if (service === "n8n") {
      if (request.headers["x-afsaira-key"] !== n8nSecret) return send(403, {});
      world.events.push(body);
      return send(200, {});
    }

    if (service === "shiprocket") {
      const what = path.replace("/v1/external", "");
      world.calls.push(what);
      if (what === "/auth/login") return body.email === shiprocket.email && body.password === shiprocket.password ? send(200, { token: shiprocket.token }) : send(403, { message: "Invalid email and password combination" });
      if (authorization !== `Bearer ${shiprocket.token}`) return send(401, { message: "Token has expired" });
      if (what.startsWith("/courier/serviceability")) {
        if (url.searchParams.get("delivery_postcode") === "999999") return send(200, { status: 404, message: "No Courier Serviceable" });
        return send(200, {
          status: 200,
          data: { available_courier_companies: [
            { courier_company_id: 24, courier_name: "Practice Air", rate: 148, etd: "Jan 04, 2027" }, { courier_company_id: 10, courier_name: "Practice Surface", rate: world.courierRate, etd: "Jan 06, 2027" }, { courier_company_id: 5, courier_name: "No Price", rate: "N/A", etd: "" },
          ] },
        });
      }
      if (what === "/orders/create/adhoc") {
        const wrong = ["order_id", "order_date", "pickup_location", "billing_customer_name", "billing_address", "billing_city", "billing_pincode", "billing_state", "billing_email", "sub_total", "length", "weight"].filter((k) => !body[k]);
        if (wrong.length || !/^\d{10}$/.test(body.billing_phone) || !/^[A-Za-z0-9-]{1,50}$/.test(body.order_id)) return send(422, { message: "The given data was invalid.", errors: Object.fromEntries(wrong.map((k) => [k, [`The ${k} field is required.`]])) });
        const parcel = [...world.parcels.values()].find((p) => p.order.order_id === body.order_id) ?? { shipment: 5000 + world.parcels.size, order: body, awb: null, status: 0, scans: [] };
        world.parcels.set(parcel.shipment, parcel);
        return send(200, { order_id: parcel.shipment + 90000, shipment_id: parcel.shipment, status: "NEW", status_code: 1 });
      }
      const parcel = world.parcels.get(Number(body.shipment_id?.[0] ?? body.shipment_id ?? what.split("/")[2]));
      if (what === "/courier/assign/awb") {
        if (parcel.awb) return send(400, { message: `AWB is already assigned with awb - ${parcel.awb}` });
        const rate = body.courier_id === 24 ? 148 : world.courierRate;
        if (world.wallet < rate) return send(200, { status_code: 350, message: "Please recharge your ShipRocket wallet.", awb_assign_status: 0 });
        world.wallet -= rate;
        parcel.awb = `19${parcel.shipment}${Math.floor(Math.random() * 1e6)}`;
        parcel.courier = body.courier_id === 24 ? "Practice Air" : "Practice Surface";
        world.byAwb.set(parcel.awb, parcel);
        if (trouble.assign === "cut") return response.destroy();
        return send(200, { awb_assign_status: 1, response: { data: { awb_code: parcel.awb, courier_name: parcel.courier, courier_company_id: body.courier_id } } });
      }
      if (what === "/courier/generate/pickup") {
        if (trouble.pickup) return send(400, { message: "Pickup is not available today" });
        if (parcel.pickup) return send(400, { message: "Already in Pickup Queue." });
        parcel.pickup = true;
        return send(200, { pickup_status: 1, response: { pickup_scheduled_date: "2027-01-02 09:00:00" } });
      }
      if (what === "/courier/generate/label") return send(200, { label_created: 1, label_url: `${at}/label/${parcel.shipment}` });
      if (what === "/orders/cancel/shipment/awbs") {
        const one = world.byAwb.get(body.awbs[0]);
        if (!one || one.status) return send(200, { message: "AWB cannot be cancelled" });
        Object.assign(one, { cancelled: true });
        world.wallet += 92.5;
        return send(200, { message: "Shipment(s) have been cancelled" });
      }
      if (what.startsWith("/shipments/")) return send(200, parcel ? { data: { awb: parcel.awb ?? "", courier: parcel.courier ?? "" } } : {});
      if (what.startsWith("/courier/track/awb/")) {
        const one = world.byAwb.get(what.split("/").pop());
        return send(200, { tracking_data: one?.status ? { track_status: 1, shipment_status: one.status, shipment_track_activities: one.scans } : { track_status: 0, shipment_status: 0, error: "No activities found" } });
      }
    }
    send(404, { message: `The stand-in does not know ${request.method} ${url.pathname}` });
  });
  await new Promise((resolve, reject) => world.server.once("error", reject).listen(port, resolve));
  return world;
}
export const parcelKey = shiprocket.hook;
