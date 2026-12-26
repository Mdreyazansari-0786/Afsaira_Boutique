export type Sent = { ok: boolean; code: string; errors: Record<string, string>; data: Record<string, unknown> };

/** Sends a small request to our own server. Never throws; a lost connection gives the code "offline". */
export async function send(path: string, method: "POST" | "PUT" | "DELETE", body?: unknown): Promise<Sent> {
  try {
    const response = await fetch(path, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(30_000),
    });
    const data = (await response.json()) as Record<string, unknown>;
    return {
      ok: response.ok,
      code: typeof data.code === "string" ? data.code : "",
      errors: (data.errors as Record<string, string> | undefined) ?? {},
      data,
    };
  } catch {
    return { ok: false, code: "offline", errors: {}, data: {} };
  }
}

const shared: Record<string, string> = {
  offline: "We could not confirm that this was saved. Check your connection and try again.",
  "signed-out": "You have been signed out. Sign in again and repeat this.",
  "too-many": "That is a lot of tries in one hour. Please wait and try again later.",
  closed: "This is switched off at the moment. Please contact us directly.",
  invalid: "Please check the marked answers.",
};
export const explain = (code: string, own: Record<string, string> = {}) =>
  own[code] ?? shared[code] ?? "Something went wrong and nothing was saved. Please try again in a moment.";

/** After an error, takes the keyboard to the first field that needs attention. */
export const focusFirstError = (form: HTMLElement | null) =>
  requestAnimationFrame(() => form?.querySelector<HTMLElement>("[aria-invalid], [data-invalid]")?.focus());
