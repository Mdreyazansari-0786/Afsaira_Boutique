import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import type { z } from "@/lib/zod";
import { fieldErrors } from "@/lib/orders/schema";
import { accountsAreOpen } from "./services";
import { getCustomer, type Customer } from "./session";

export const reply = (status: number, body: Record<string, unknown>) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Only pages of this website may send requests that change something. */
export function sameSite(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return Boolean(origin && host) && new URL(origin as string).host === host;
  } catch {
    return false;
  }
}

/**
 * The visitor's internet address, as reported by the hosting provider. Under
 * IPv6 one home has billions of addresses, so there its network counts.
 */
export function visitor(request: Request) {
  const address = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim().toLowerCase() || "unknown";
  if (!address.includes(":") || address.includes(".")) return address.replace(/^::ffff:/, "");
  const [start = "", end] = address.split("::");
  const left = start ? start.split(":") : [];
  const right = end ? end.split(":") : [];
  const groups = end === undefined ? left : [...left, ...Array<string>(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right];
  return groups.slice(0, 4).map((group) => group.replace(/^0+(?=.)/, "")).join(":");
}

/** Logged without any customer details. */
export function logFailure(what: string, error: unknown) {
  console.error(`${what}:`, error instanceof Error ? error.message : ((error as { message?: string })?.message ?? "unknown error"));
}

/** Compares two secrets without giving away, by how long it takes, how much of them matched. */
export function sameSecret(given: string | null | undefined, expected: string | undefined) {
  if (!given || !expected) return false;
  const code = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(code(given), code(expected));
}

/** Reads what was sent, giving up as soon as it is larger than allowed. */
async function readBytes(request: Request, most: number): Promise<Buffer<ArrayBuffer> | "too-large"> {
  if (Number(request.headers.get("content-length") ?? 0) > most) return "too-large";
  const parts: Uint8Array[] = [];
  let size = 0;
  if (request.body) {
    for await (const part of request.body as unknown as AsyncIterable<Uint8Array>) {
      size += part.length;
      if (size > most) return "too-large";
      parts.push(part);
    }
  }
  return Buffer.concat(parts);
}

/** The exact text another service sent, or null when it is larger than such a message can be. */
export async function readRaw(request: Request, most = 200_000) {
  const bytes = await readBytes(request, most);
  return bytes === "too-large" ? null : bytes.toString("utf8");
}

/** Reads a form with a file. Null when it cannot be read. */
export async function readForm(request: Request, most: number): Promise<FormData | "too-large" | null> {
  const type = request.headers.get("content-type") ?? "";
  if (!type.startsWith("multipart/form-data") || !request.body) return null;
  const bytes = await readBytes(request, most);
  if (bytes === "too-large") return bytes;
  return new Response(bytes, { headers: { "Content-Type": type } }).formData().catch(() => null);
}

export async function readJson(request: Request, most = 10_000) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) return undefined;
  // A letter can take up to four bytes: Hindi takes three
  const bytes = await readBytes(request, most * 4);
  const text = bytes === "too-large" ? null : bytes.toString("utf8");
  if (text === null || text.length > most) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

/** The checks every small request goes through before any work is done. */
export async function readRequest<S extends z.ZodType>(request: Request, shape: S): Promise<{ data: z.output<S> } | { refused: Response }> {
  if (!sameSite(request)) return { refused: reply(403, { code: "refused" }) };
  if (!accountsAreOpen()) return { refused: reply(503, { code: "closed" }) };
  const body = await readJson(request);
  if (body === undefined) return { refused: reply(400, { code: "unreadable" }) };
  const parsed = shape.safeParse(body);
  return parsed.success ? { data: parsed.data } : { refused: reply(422, { code: "invalid", errors: fieldErrors(parsed.error) }) };
}

/** The same, for requests that need someone to be signed in. */
export async function readCustomerRequest<S extends z.ZodType>(
  request: Request,
  shape: S,
): Promise<{ data: z.output<S>; customer: Customer } | { refused: Response }> {
  if (!sameSite(request)) return { refused: reply(403, { code: "refused" }) };
  const customer = await getCustomer();
  if (accountsAreOpen() && !customer) return { refused: reply(401, { code: "signed-out" }) };
  const read = await readRequest(request, shape);
  return "refused" in read ? read : { data: read.data, customer: customer as Customer };
}
