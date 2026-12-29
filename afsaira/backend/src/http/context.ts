import { AsyncLocalStorage } from "node:async_hooks";
import type { CookieOptions, Response } from "express";
import type { Request } from "express";
import { env } from "../services/settings";

/**
 * What belongs to the request being answered: its cookies, whom we have already
 * looked up, and what is left to do after the reply. Any function can ask for
 * it, so it does not have to be handed down through every call.
 */
type Context = { request: Request; response: Response; memory: Map<unknown, Map<string, unknown>> };
const store = new AsyncLocalStorage<Context>();

export const withContext = <T>(request: Request, response: Response, work: () => T) => store.run({ request, response, memory: new Map() }, work);

/** For the scheduled job, which has no visitor. */
export const withoutRequest = <T>(work: () => T) => store.exit(work);

function current() {
  const context = store.getStore();
  if (!context) throw new Error("This can only be used while a request is being answered.");
  return context;
}

export const readCookie = (name: string) => (current().request.cookies as Record<string, string | undefined>)[name];

const usual = (): CookieOptions => ({
  httpOnly: true,
  // Browsers accept it without https only on this computer
  secure: env("NODE_ENV") === "production" && !env("FRONTEND_URL")?.startsWith("http://localhost"),
  sameSite: "lax",
  path: "/",
  // Needed when the website and this server have different names under one domain
  ...(env("COOKIE_DOMAIN") && { domain: env("COOKIE_DOMAIN") }),
});
/** `maxAge` in seconds. */
export const setCookie = (name: string, value: string, options: CookieOptions & { maxAge: number }) =>
  current().response.cookie(name, value, { ...usual(), ...options, maxAge: options.maxAge * 1000 });
export const dropCookie = (name: string) => current().response.clearCookie(name, usual());

/** The visitor's internet address. TRUST_PROXY says how many of our own proxies stand in front. */
export const address = () => current().request.ip ?? "unknown";

/** Looks something up once per request, however many parts of the code ask. */
export function once<A extends unknown[], R>(work: (...args: A) => R): (...args: A) => R {
  return (...args) => {
    const memory = store.getStore()?.memory;
    if (!memory) return work(...args);
    const known = memory.get(work) ?? new Map<string, unknown>();
    memory.set(work, known);
    const key = JSON.stringify(args);
    if (!known.has(key)) known.set(key, work(...args));
    return known.get(key) as R;
  };
}

/** Does some work once the reply has left, so that nobody waits for it. */
export function after(work: () => Promise<unknown>) {
  const response = store.getStore()?.response;
  // Not inside a request: the scheduled job does it
  if (!response) return;
  const run = () => void work().catch((error: unknown) => console.error("Not finished after a reply:", error instanceof Error ? error.message : "unknown error"));
  if (response.writableFinished) run();
  else response.once("finish", run);
}
