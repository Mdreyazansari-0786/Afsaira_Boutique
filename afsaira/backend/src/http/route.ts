import { PassThrough, Readable } from "node:stream";
import { finished } from "node:stream/promises";
import type { ReadableStream } from "node:stream/web";
import type { RequestHandler } from "express";
import type { Staff } from "../services/admin/staff";
import type { Customer } from "../services/session";

/**
 * Our handlers take a standard Request and return a standard Response. Express
 * finds the right one, runs the checks in front of it and sends the answer.
 */
export type Answer = Response;
export type Call = {
  request: Request; params: Record<string, string>; query: URLSearchParams;
  /** Filled in by requireCustomer. */
  customer: Customer;
  /** Filled in by requireStaff. */
  staff: Staff;
};
export type Handler = (call: Call) => Answer | Promise<Answer>;

export const route = (handler: Handler): RequestHandler => async (incoming, outgoing) => {
  const url = new URL(incoming.originalUrl, "http://localhost");
  const headers = new Headers();
  for (const [name, value] of Object.entries(incoming.headers)) for (const one of [value ?? []].flat()) headers.append(name, one);
  const hasBody = incoming.method !== "GET" && incoming.method !== "HEAD";
  // Through a stream of its own, so that giving up on a body does not cut the line before our answer has left
  const body = hasBody ? incoming.pipe(new PassThrough()) : null;
  const request = new Request(url, { method: incoming.method, headers, ...(body && { body: Readable.toWeb(body) as ReadableStream<Uint8Array>, duplex: "half" }) } as RequestInit);

  let answer: Answer;
  try {
    answer = await handler({ request, params: incoming.params as Record<string, string>, query: url.searchParams, customer: outgoing.locals.customer as Customer, staff: outgoing.locals.staff as Staff });
  } finally {
    // An upload that was refused before its end is let run out first. Browsers show a broken connection otherwise, and not our answer.
    if (body && !incoming.readableEnded) {
      incoming.unpipe(body).resume();
      await finished(incoming, { signal: AbortSignal.timeout(20_000) }).catch(() => {});
    }
  }
  if (outgoing.headersSent) return;
  outgoing.status(answer.status);
  answer.headers.forEach((value, name) => outgoing.setHeader(name, value));
  outgoing.send(Buffer.from(await answer.arrayBuffer()));
};
