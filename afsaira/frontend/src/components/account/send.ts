import { API, apiUrl } from "@/lib/api/address";

export type Sent = { ok: boolean; code: string; message: string; errors: Record<string, string>; data: Record<string, unknown> };

/**
 * The one way in which the browser sends something to the AFSAIRA server. The
 * session cookie goes along by itself. Never throws; a lost connection gives the
 * code "offline", and `ok` is true only when the server says that it is done.
 */
export async function send(path: string, method: "POST" | "PUT" | "PATCH" | "DELETE", body?: unknown, wait = 30_000): Promise<Sent> {
  const form = body instanceof FormData;
  try {
    const response = await fetch(apiUrl(path), {
      method, credentials: "include", signal: AbortSignal.timeout(wait),
      headers: body === undefined || form ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : form ? body : JSON.stringify(body),
    });
    const data = (await response.json()) as Record<string, unknown>;
    return {
      ok: response.ok && data.ok === true,
      code: typeof data.code === "string" ? data.code : "",
      message: typeof data.message === "string" ? data.message : "",
      errors: (data.errors as Record<string, string> | undefined) ?? {},
      data,
    };
  } catch {
    return { ok: false, code: "offline", message: "", errors: {}, data: {} };
  }
}

const away = process.env.NODE_ENV === "development" ? ` (The AFSAIRA server at ${API} did not answer. Is “npm run dev” running in afsaira/backend?)` : "";
const shared: Record<string, string> = {
  offline: `We could not confirm that this was saved. Check your connection and try again.${away}`,
  "signed-out": "You have been signed out. Sign in again and repeat this.",
  "too-many": "That is a lot of tries in one hour. Please wait and try again later.",
  closed: "This is switched off at the moment. Please contact us directly.",
  invalid: "Please check the marked answers.",
};
/** Our own words for a problem first, then the server's. */
export const explain = (result: Pick<Sent, "code"> & Partial<Sent>, own: Record<string, string> = {}) =>
  own[result.code] ?? shared[result.code] ?? (result.message || "Something went wrong and nothing was saved. Please try again in a moment.");

/** After an error, takes the keyboard to the first field that needs attention. */
export const focusFirstError = (form: HTMLElement | null) =>
  requestAnimationFrame(() => form?.querySelector<HTMLElement>("[aria-invalid], [data-invalid]")?.focus());
