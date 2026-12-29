import "server-only";
import { cookies } from "next/headers";
import { API } from "./address";

/**
 * Reads from the AFSAIRA server while a page is being made. The website holds no
 * database key: it passes the visitor's session cookie on, and the server decides
 * what that visitor may see.
 */

/** BACKEND_URL is only for hosting where the server has a shorter way than the public address. */
const address = (process.env.BACKEND_URL || API).replace(/\/+$/, "");
const SESSION = "afsaira-session";

export class Unanswered extends Error {
  /** Next.js hands this to the error page, also where it hides the message. */
  readonly digest: string;
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
    this.digest = status ? `server-${status}` : "server-away";
  }
}

async function get<T>(path: string, options: RequestInit): Promise<T | null> {
  let response: Response;
  try {
    response = await fetch(`${address}${path}`, { signal: AbortSignal.timeout(25_000), ...options });
  } catch (error) {
    throw new Unanswered(0, "server-away", `The AFSAIRA server does not answer at ${address}. Start it with "npm run dev" in afsaira/backend. (${(error as Error).message})`);
  }
  if (response.status === 404) return null;
  const answer = (await response.json().catch(() => null)) as (T & { code?: string; message?: string }) | null;
  if (response.ok && answer) return answer;
  throw new Unanswered(response.status, answer?.code ?? "failed", `The AFSAIRA server answered ${response.status} to ${path}: ${answer?.message ?? "no reason given"}`);
}

/** For the visitor who asks, always fresh. Null when it does not exist or is not theirs. */
export async function ask<T>(path: string): Promise<T | null> {
  const session = (await cookies()).get(SESSION)?.value;
  return get<T>(path, { cache: "no-store", headers: session ? { Cookie: `${SESSION}=${session}` } : undefined });
}

export type PublicPart = "site" | "products" | "gallery";
/**
 * The same for everyone: kept for a minute, and read again at once after staff
 * change something. If the server does not answer, Next.js keeps showing the last
 * good page. Only a build may go on without it, with `without` in its place.
 */
export async function askForAll<T>(path: string, part: PublicPart, without: T): Promise<T> {
  try {
    const answer = await get<T>(path, { next: { revalidate: 60, tags: [part] } });
    if (answer) return answer;
    throw new Error(`Nothing at ${path}.`);
  } catch (error) {
    if (process.env.NEXT_PHASE !== "phase-production-build") throw error;
    console.warn(`Built without ${path}: ${(error as Error).message}`);
    return without;
  }
}

/** "?view=open&after=…", leaving out what is empty. */
export function query(values: Record<string, string | number | boolean | undefined | null>) {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(values)) if (value) params.set(name, String(value));
  const text = params.toString();
  return text && `?${text}`;
}
