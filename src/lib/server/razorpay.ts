import "server-only";
import { createHmac } from "node:crypto";
import { sameSecret } from "./request";
import { razorpay } from "./services";

/** The few Razorpay calls the website makes. Amounts there are in paise. */

export type RazorpayPayment = { id: string; order_id: string | null; amount: number; currency: string; status: "created" | "authorized" | "captured" | "refunded" | "failed"; captured: boolean; method?: string; created_at: number };
export type RazorpayRefund = { id: string; payment_id: string; amount: number; currency: string; status: "pending" | "processed" | "failed"; created_at: number };

async function ask<T>(path: string, body?: Record<string, unknown>) {
  const { api, key, secret } = razorpay();
  const response = await fetch(`${api}/v1${path}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Basic ${Buffer.from(`${key}:${secret}`).toString("base64")}`, ...(body && { "Content-Type": "application/json" }) },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  const answer = (await response.json().catch(() => ({}))) as T & { error?: { description?: string } };
  if (!response.ok) throw new Error(`Razorpay answered ${response.status}: ${answer.error?.description ?? "no reason given"}`);
  return answer;
}

export const createRazorpayOrder = (amount: number, reference: string) =>
  ask<{ id: string }>("/orders", { amount: amount * 100, currency: "INR", receipt: reference, notes: { reference } });

const plain = (id: string) => encodeURIComponent(id);
export const readPayment = (id: string) => ask<RazorpayPayment>(`/payments/${plain(id)}`);
export const paymentsFor = async (order: string) => (await ask<{ items: RazorpayPayment[] }>(`/orders/${plain(order)}/payments`)).items ?? [];
export const readRefund = (id: string) => ask<RazorpayRefund>(`/refunds/${plain(id)}`);
export const refundsFor = async (payment: string) => (await ask<{ items: RazorpayRefund[] }>(`/payments/${plain(payment)}/refunds?count=100`)).items ?? [];
export const capture = (payment: RazorpayPayment) => ask<RazorpayPayment>(`/payments/${plain(payment.id)}/capture`, { amount: payment.amount, currency: payment.currency });

const sign = (text: string, secret: string) => createHmac("sha256", secret).update(text).digest("hex");

/** Proof that the answer in the customer's browser came from Razorpay. */
export const isRealAnswer = (order: string, payment: string, signature: string) => sameSecret(signature, sign(`${order}|${payment}`, razorpay().secret));
/** Proof that a webhook came from Razorpay. Needs the message exactly as it arrived. */
export const isRealWebhook = (raw: string, signature: string | null) => sameSecret(signature, sign(raw, razorpay().webhookSecret));
