import { createHash, timingSafeEqual } from "node:crypto";
import { site } from "@/shared/site";
import { address } from "../http/context";
import { env } from "./settings";

/** Websites that may use this server: our own, and any others named in EXTRA_ORIGINS. */
export const ourWebsites = () => [site.url, ...(env("EXTRA_ORIGINS") ?? "").split(",").map((one) => one.trim().replace(/\/+$/, "")).filter(Boolean)];

/** Only pages of our own website may send requests that change something. Browsers always say where a page came from. */
export const sameSite = (request: Request) => ourWebsites().includes(request.headers.get("origin") ?? "");

/** The visitor's internet address. Under IPv6 one home has billions of addresses, so there its network counts. */
export function visitor() {
  const from = address().toLowerCase();
  if (!from.includes(":") || from.includes(".")) return from.replace(/^::ffff:/, "");
  const [start = "", end] = from.split("::");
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
