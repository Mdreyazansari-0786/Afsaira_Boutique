import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { addUser } from "./sample.mjs";
import { apiOf } from "./site.mjs";

const run = randomUUID().slice(0, 8);

/** Uses the website the way browsers do: pages come from the website, and /api from the API. */
export function visit(site) {
  let visitor = 0;
  async function call(method, path, body, { cookie, headers = {}, from = `10.${site.slice(-2)}.0.${++visitor % 250}`, to = site } = {}) {
    const form = body instanceof FormData;
    const response = await fetch(`${path.startsWith("/api/") ? apiOf(to) : to}${path}`, {
      method, redirect: "manual", body: body === undefined || form ? body : JSON.stringify(body),
      headers: { ...(!form && { "Content-Type": "application/json" }), Origin: to, "X-Forwarded-For": from, ...(cookie && { Cookie: cookie }), ...headers },
    });
    const text = await response.text();
    let json = {};
    try {
      json = JSON.parse(text);
    } catch {
      // Not JSON: a page or a file
    }
    return { ...json, status: response.status, headers: response.headers, text };
  }

  const signIn = async (email, password = "sample-pass-1") => {
    const result = await call("POST", "/api/auth/login", { email, password });
    assert.equal(result.status, 200, result.text);
    const raw = result.headers.get("set-cookie");
    return { cookie: raw.split(";")[0], raw };
  };
  let people = 0;
  async function person(options = {}) {
    const email = `person${++people}-${site.slice(-2)}-${run}@example.com`;
    const uid = await addUser({ email, ...options });
    return { uid, email, ...(await signIn(email)) };
  }
  return { call, signIn, person };
}

let made = 0;
const letters = "23456789ABCDEFGHJKMNPQRSTVWXYZ";
export const newReference = () => `AF-${[...randomUUID().replaceAll("-", "")].slice(0, 6).map((c) => letters[parseInt(c, 16)]).join("")}${letters[made++ % 30]}`;
