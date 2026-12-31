import type { ErrorRequestHandler, RequestHandler } from "express";
import type { Area } from "@/shared/admin/areas";
import { fieldErrors } from "@/shared/orders/schema";
import type { z } from "@/shared/zod";
import { identify, may, type Need } from "../services/admin/staff";
import { withinLimits, withinLooks } from "../services/rate-limit";
import { logFailure, ourWebsites, readJson, visitor } from "../services/request";
import { accountsAreOpen, firebaseIsSetUp } from "../services/services";
import { getCustomer } from "../services/session";
import { reply } from "./reply";
import type { Answer } from "./route";

/** The checks that stand in front of the work: where a request comes from, who sends it and what is in it. */

/** Thrown to answer at once with something other than success. */
export class Refused extends Error {
  constructor(readonly status: number, readonly body: { code: string } & Record<string, unknown>) {
    super(body.code);
  }
}
export const refuse = (status: number, code: string, more: Record<string, unknown> = {}): never => {
  throw new Refused(status, { code, ...more });
};

/** Requests that change something must come from a page of our own website. This keeps other websites from using somebody's sign-in. */
export const fromOurWebsite: RequestHandler = (request, _response, next) => {
  if (!["GET", "HEAD", "OPTIONS"].includes(request.method) && !ourWebsites().includes(request.headers.origin ?? "")) refuse(403, "refused");
  next();
};

export const accountsOpen: RequestHandler = (_request, _response, next) => {
  if (!accountsAreOpen()) refuse(503, "closed");
  next();
};
export const databaseReady: RequestHandler = (_request, _response, next) => {
  if (!firebaseIsSetUp()) refuse(503, "closed");
  next();
};

/** Lets only a signed-in customer through. */
export const requireCustomer: RequestHandler = async (_request, response, next) => {
  if (!accountsAreOpen()) refuse(503, "closed");
  response.locals.customer = (await getCustomer()) ?? refuse(401, "signed-out");
  next();
};

/** Lets only staff through, and only with the access the work needs. Read from the database each time, never from the browser. */
export const requireStaff = (need?: Need): RequestHandler => async (_request, response, next) => {
  if (!accountsAreOpen()) refuse(503, "closed");
  const { state, staff } = await identify();
  if (state === "signed-out") refuse(401, "signed-out");
  if (!staff) return refuse(403, "not-staff");
  if (!may(staff, need)) refuse(403, "not-allowed");
  response.locals.staff = staff;
  next();
};
export const anyOf = (...areas: Area[]) => areas;

/** Reads the JSON that was sent and checks every field. */
export async function readBody<S extends z.ZodType>(request: Request, shape: S, most?: number): Promise<z.output<S>> {
  const body = await readJson(request, most);
  if (body === undefined) refuse(400, "unreadable");
  return check(shape, body);
}
export function check<S extends z.ZodType>(shape: S, value: unknown): z.output<S> {
  const parsed = shape.safeParse(value);
  if (!parsed.success) return refuse(422, "invalid", { errors: fieldErrors(parsed.error) });
  return parsed.data;
}

/** At most this many in an hour, for one person and for everybody together. */
export async function limit(kind: string, perPerson: number, together: number, who = visitor()) {
  if (!(await withinLimits(kind, who, perPerson, together))) refuse(429, "too-many");
}

/** Turns the word that a service gives back into an answer. */
export const outcome = (result: string, done: Record<string, unknown> = {}, status = 200): Answer =>
  result === "saved" ? reply(status, done) : reply(result === "not-found" ? 404 : 409, { code: result });

/** The same for requests that only read, without touching the database. */
export function limitLooks(kind: string, perPerson: number) {
  if (!withinLooks(kind, visitor(), perPerson)) refuse(429, "too-many");
}

/** The last stop. The visitor never sees what went wrong inside. */
export const onError: ErrorRequestHandler = async (error: unknown, request, response, _next) => {
  const answer = error instanceof Refused ? reply(error.status, error.body) : reply(502, { code: "failed", ...explain(error) });
  if (!(error instanceof Refused)) logFailure(`${request.method} ${request.path}`, error);
  if (response.headersSent) return void response.end();
  response.status(answer.status).set("Cache-Control", "no-store").type("json").send(await answer.text());
};

/** The few causes that only the owner can remove, in words that give no secret away. */
export function explain(error: unknown): { message?: string } {
  const { code, message = "" } = (error ?? {}) as { code?: number | string; message?: string };
  if (code === 16 || /invalid_grant|invalid_client|invalid authentication credentials|OAuth2? access token|DECODER|PEM|private key/i.test(message)) return { message: "The server's Firebase key was not accepted. Check FIREBASE_PRIVATE_KEY in backend/.env, and that this computer's clock is right." };
  if (code === 5 && /database/i.test(message)) return { message: "The Firestore database has not been created yet." };
  if (code === 9 && /index/i.test(message)) return { message: "A database index is missing. Publish firestore.indexes.json." };
  if (code === 8 || /quota/i.test(message)) return { message: "The free daily limit of the database is used up. It starts again tomorrow." };
  if (code === 14 || /ENOTFOUND|ECONNREFUSED|ETIMEDOUT|fetch failed|EAI_AGAIN/.test(message)) return { message: "The server could not reach Firebase. Check its internet connection, firewall and antivirus." };
  return {};
}
