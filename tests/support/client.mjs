import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { addUser } from "./sample.mjs";

const identity = `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts`;
const run = randomUUID().slice(0, 8);

/** Uses the website the way browsers do. */
export function visit(site) {
  let visitor = 0;
  async function call(method, path, body, { cookie, headers = {}, from = `10.${site.slice(-2)}.0.${++visitor % 250}`, to = site } = {}) {
    const form = body instanceof FormData;
    const response = await fetch(`${to}${path}`, {
      method, redirect: "manual", body: body === undefined || form ? body : JSON.stringify(body),
      headers: { ...(!form && { "Content-Type": "application/json" }), Origin: to, "X-Forwarded-For": from, ...(cookie && { Cookie: cookie }), ...headers },
    });
    const text = await response.text();
    let json = {};
    try {
      json = JSON.parse(text);
    } catch {}
    return { status: response.status, headers: response.headers, text, ...json };
  }

  const idTokenFor = async (email, password = "sample-pass-1") => {
    const response = await fetch(`${identity}:signInWithPassword?key=x`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password, returnSecureToken: true }) });
    return (await response.json()).idToken;
  };
  const signIn = async (email) => {
    const result = await call("POST", "/api/session", { idToken: await idTokenFor(email) });
    assert.equal(result.status, 200);
    return { cookie: result.headers.get("set-cookie").split(";")[0], raw: result.headers.get("set-cookie") };
  };
  let people = 0;
  async function person(options = {}) {
    const email = `person${++people}-${site.slice(-2)}-${run}@example.com`;
    const uid = await addUser({ email, ...options });
    return { uid, email, ...(await signIn(email)) };
  }
  return { call, idTokenFor, signIn, person };
}

let made = 0;
const letters = "23456789ABCDEFGHJKMNPQRSTVWXYZ";
export const newReference = () => `AF-${[...randomUUID().replaceAll("-", "")].slice(0, 6).map((c) => letters[parseInt(c, 16)]).join("")}${letters[made++ % 30]}`;
