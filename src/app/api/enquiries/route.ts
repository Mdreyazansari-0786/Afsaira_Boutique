import { pictureLimits } from "@/lib/enquiry/options";
import { readEnquiry } from "@/lib/enquiry/schema";
import { saveEnquiry } from "@/lib/server/enquiries";
import { isPicture } from "@/lib/server/pictures";
import { bookingIsOpen } from "@/lib/server/services";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BODY = 4_300_000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const reply = (status: number, body: Record<string, unknown>) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Only pages of this website may send enquiries. */
function sameSite(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return Boolean(origin && host) && new URL(origin as string).host === host;
  } catch {
    return false;
  }
}

/** Reads the request, giving up as soon as it is larger than allowed. */
async function readForm(request: Request) {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY || !request.body) return null;
  const parts: Uint8Array[] = [];
  let size = 0;
  for await (const part of request.body as unknown as AsyncIterable<Uint8Array>) {
    size += part.length;
    if (size > MAX_BODY) return null;
    parts.push(part);
  }
  const type = request.headers.get("content-type") ?? "";
  return new Response(Buffer.concat(parts), { headers: { "Content-Type": type } }).formData();
}

export async function POST(request: Request) {
  if (!sameSite(request)) return reply(403, { code: "refused" });
  if (!bookingIsOpen()) return reply(503, { code: "closed" });

  let form: FormData | null;
  let answers: unknown;
  try {
    form = await readForm(request);
    if (!form) return reply(413, { code: "too-large" });
    const text = form.get("answers");
    if (typeof text !== "string" || text.length > 12_000) return reply(400, { code: "unreadable" });
    answers = JSON.parse(text);
  } catch {
    return reply(400, { code: "unreadable" });
  }

  // A hidden field that people never see. Automated senders fill it in.
  if (form.get("company")) return reply(400, { code: "unreadable" });

  const id = form.get("id");
  if (typeof id !== "string" || !UUID.test(id)) return reply(400, { code: "unreadable" });

  const result = readEnquiry(answers);
  if (!result.ok) return reply(422, { code: "invalid", errors: result.errors });

  const files = form.getAll("pictures");
  if (files.length > pictureLimits.count || files.some((f) => typeof f === "string")) return reply(400, { code: "unreadable" });
  const pictures = await Promise.all((files as File[]).map(async (f) => Buffer.from(await f.arrayBuffer())));
  if (!pictures.every(isPicture)) return reply(422, { code: "bad-picture" });

  try {
    const address = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const outcome = await saveEnquiry(id, result.enquiry, pictures, address);
    if (outcome.status === "too-many") return reply(429, { code: "too-many" });
    return reply(outcome.status === "saved" ? 201 : 200, { reference: outcome.reference });
  } catch (error) {
    // Logged without any customer details
    console.error("Enquiry not saved:", error instanceof Error ? error.message : (error as { message?: string })?.message ?? "unknown error");
    return reply(502, { code: "not-saved" });
  }
}
