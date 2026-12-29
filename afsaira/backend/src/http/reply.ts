/** Every answer is JSON. A problem has a `code` for programs and a `message` for people. */

const messages: Record<string, string> = {
  refused: "This request did not come from an address that may use this server.",
  closed: "This part of the website is not switched on. See the set-up steps in the README.",
  unreadable: "The request could not be read. Check its content type and fields.",
  invalid: "Some answers are missing or wrong. See `errors`.",
  "signed-out": "Sign in first.",
  "not-staff": "This account has no access to the admin area.",
  "not-allowed": "Your access does not include this.",
  "not-found": "This does not exist.",
  "no-route": "There is no such address in this API.",
  "too-many": "Too many tries. Wait a while and try again.",
  "too-large": "This is too large.",
  changed: "Somebody changed this in the meantime. Load it again.",
  failed: "Something went wrong and nothing was saved.",
  "not-saved": "Something went wrong and nothing was saved.",
};

const headers = { "Cache-Control": "no-store" };
export function reply(status: number, body: Record<string, unknown>) {
  const code = typeof body.code === "string" ? body.code : null;
  return Response.json(status < 400 ? { ok: true, ...body } : { ok: false, ...body, ...(code && !body.message && { message: messages[code] ?? "This is not possible right now." }) }, { status, headers });
}
