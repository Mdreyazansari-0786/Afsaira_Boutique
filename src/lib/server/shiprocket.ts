import "server-only";
import type { Address } from "@/lib/orders/schema";
import { courierService } from "./services";

/**
 * The Shiprocket calls the website makes. Shiprocket has no practice mode:
 * booking a courier charges the wallet. It also answers "200" to things it
 * refuses, so every answer is read, not only its number.
 */

/** Shiprocket said no, and nothing happened. The reason is safe to show to staff. */
export class Refused extends Error {}
/** No clear answer, so it may have happened. Look before trying again. */
export class Unsure extends Error {}

type Answer = Record<string, unknown> & { message?: string };
let token: { value: string; until: number; for: string } | null = null;

const service = () => {
  const settings = courierService();
  if (!settings) throw new Refused("Courier booking is switched off.");
  return settings;
};

async function logIn(fresh: boolean) {
  const { api, email, password } = service();
  if (!fresh && token && token.for === email && token.until > Date.now()) return token.value;
  const response = await fetch(`${api}/v1/external/auth/login`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }), signal: AbortSignal.timeout(15_000), cache: "no-store",
  }).catch(() => null);
  const answer = (await response?.json().catch(() => null)) as { token?: string } | null;
  if (!answer?.token) throw new Refused("Shiprocket did not accept our sign-in. Check the API user's email and password.");
  // Lasts ten days; asked for again well before that
  token = { value: answer.token, until: Date.now() + 5 * 864e5, for: email };
  return token.value;
}

async function ask(method: "GET" | "POST", path: string, body?: unknown, again = false): Promise<Answer> {
  const { api } = service();
  const bearer = await logIn(again);
  let response: Response;
  let answer: Answer;
  try {
    response = await fetch(`${api}/v1/external${path}`, {
      method, headers: { Authorization: `Bearer ${bearer}`, ...(body !== undefined && { "Content-Type": "application/json" }) },
      body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(25_000), cache: "no-store",
    });
    const text = await response.text();
    answer = text ? (JSON.parse(text) as Answer) : {};
  } catch {
    throw new Unsure("Shiprocket did not answer clearly.");
  }
  if (response.status === 401 && !again) return ask(method, path, body, true);
  if (response.status >= 500) throw new Unsure(`Shiprocket has a problem at the moment (${response.status}).`);
  if (!response.ok) throw new Refused(reason(answer));
  return answer;
}

function reason(answer: Answer) {
  const errors = answer.errors && typeof answer.errors === "object" ? Object.values(answer.errors as Record<string, unknown>).flat().filter((e) => typeof e === "string") : [];
  return ([answer.message, ...errors].filter(Boolean).join(" ") || "Shiprocket refused without giving a reason.").slice(0, 300);
}

export type Size = { weight: number; length: number; breadth: number; height: number };
export type CourierOption = { id: number; name: string; rate: number; arrives: string | null };

/** Couriers that go to this PIN code, cheapest first. */
export async function courierPrices(pincode: string, size: Size, value: number, cod: boolean): Promise<CourierOption[]> {
  const query = new URLSearchParams({
    pickup_postcode: service().pin, delivery_postcode: pincode, weight: String(size.weight), cod: cod ? "1" : "0", declared_value: String(value), is_return: "0",
    length: String(size.length), breadth: String(size.breadth), height: String(size.height),
  });
  const answer = await ask("GET", `/courier/serviceability/?${query}`);
  const found = (answer.data as { available_courier_companies?: Record<string, unknown>[] } | undefined)?.available_courier_companies ?? [];
  if (found.length === 0) throw new Refused(answer.message ?? "No courier goes to this PIN code.");
  return found
    .map((c) => ({ id: Number(c.courier_company_id), name: String(c.courier_name ?? ""), rate: Number(c.rate), arrives: typeof c.etd === "string" && c.etd ? c.etd.slice(0, 30) : null }))
    // A courier without a price cannot be compared, and would be a surprise on the bill
    .filter((c) => Number.isInteger(c.id) && c.name && Number.isFinite(c.rate) && c.rate > 0)
    .sort((a, b) => a.rate - b.rate)
    .slice(0, 6);
}

type NewParcel = { id: string; address: Address; email: string; garment: string; value: number; size: Size; ewaybill: string | null; /** The courier collects the money. */ cod: boolean };

/** Registers the parcel. Sending the same id again gives back the same parcel, not a second one. */
export async function createParcel({ id, address, email, garment, value, size, ewaybill, cod }: NewParcel) {
  const [first = "", ...rest] = address.name.split(/\s+/);
  const now = new Date(Date.now() + 5.5 * 3600_000).toISOString();
  const answer = await ask("POST", "/orders/create/adhoc", {
    order_id: id, order_date: `${now.slice(0, 10)} ${now.slice(11, 16)}`, pickup_location: service().pickup, payment_method: cod ? "COD" : "Prepaid", sub_total: value,
    billing_customer_name: first, billing_last_name: rest.join(" "), billing_address: address.line1, billing_address_2: address.line2, billing_city: address.city.slice(0, 30),
    billing_pincode: address.pincode, billing_state: address.state, billing_country: "India", billing_email: email, billing_phone: address.phone.replace(/^\+91/, ""), shipping_is_billing: true,
    order_items: [{ name: garment.slice(0, 200), sku: id, units: 1, selling_price: value }], ...size, ...(ewaybill && { ewaybill_no: ewaybill }),
  });
  const shipment = Number(answer.shipment_id);
  if (!Number.isInteger(shipment) || shipment <= 0) throw new Refused(reason(answer));
  return shipment;
}

type Assigned = { awb: string; courier: string | null };
/** The tracking number a parcel already has, if any. */
export async function readTracking(shipment: number): Promise<Assigned | null> {
  const data = (await ask("GET", `/shipments/${shipment}`)).data as { awb?: string | null; courier?: string | null } | undefined;
  return data?.awb ? { awb: String(data.awb), courier: data.courier ?? null } : null;
}

/** Books the courier and charges the wallet. Never sends "reassign", so a repeat cannot book twice. */
export async function assignCourier(shipment: number, courier: number): Promise<Assigned> {
  const answer = await ask("POST", "/courier/assign/awb", { shipment_id: shipment, courier_id: courier, is_return: 0 });
  const data = (answer.response as { data?: Record<string, unknown> } | undefined)?.data ?? {};
  if (answer.awb_assign_status === 1 && data.awb_code) return { awb: String(data.awb_code), courier: typeof data.courier_name === "string" ? data.courier_name : null };
  throw new Refused(String(data.awb_assign_error ?? answer.message ?? answer.error ?? "Shiprocket did not assign this courier.").slice(0, 300));
}

/** Asks the courier to come. Returns the day, when the courier names one. */
export async function askForPickup(shipment: number): Promise<string | null> {
  try {
    const answer = await ask("POST", "/courier/generate/pickup", { shipment_id: [shipment] });
    if (answer.pickup_status !== 1) throw new Refused(reason(answer));
    const day = (answer.response as { pickup_scheduled_date?: string } | undefined)?.pickup_scheduled_date?.slice(0, 10);
    return day && /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : null;
  } catch (error) {
    if (error instanceof Refused && /already in pickup queue/i.test(error.message)) return null;
    throw error;
  }
}

export async function labelLink(shipment: number) {
  const answer = await ask("POST", "/courier/generate/label", { shipment_id: [shipment] });
  const link = typeof answer.label_url === "string" ? answer.label_url : "";
  if (answer.label_created !== 1 || !/^https?:\/\//.test(link)) throw new Refused(reason(answer));
  return link;
}

/** Only possible until the courier has collected the parcel. */
export async function cancelParcelBooking(awb: string) {
  const answer = await ask("POST", "/orders/cancel/shipment/awbs", { awbs: [awb] });
  if (/cannot be cancelled/i.test(answer.message ?? "")) throw new Refused(reason(answer));
  return answer.message ?? null;
}

export async function trackParcel(awb: string) {
  const data = (await ask("GET", `/courier/track/awb/${encodeURIComponent(awb)}`)).tracking_data as
    | { track_status?: number; shipment_status?: number | string; shipment_track_activities?: { date?: string }[] | null } | undefined;
  if (!data || data.track_status !== 1) return null;
  const dates = (data.shipment_track_activities ?? []).map((a) => a.date ?? "").sort();
  return { status: Number(data.shipment_status), at: dates.at(-1) || null };
}
