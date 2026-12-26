import { z } from "zod";
import { logFailure, readRequest, reply, sameSite } from "@/lib/server/request";
import { endSession, startSession } from "@/lib/server/session";

const shape = z.strictObject({ idToken: z.string().min(20).max(5000), name: z.string().trim().min(2).max(80).optional() });

export async function POST(request: Request) {
  const read = await readRequest(request, shape);
  if ("refused" in read) return read.refused;
  try {
    return (await startSession(read.data.idToken, read.data.name)) ? reply(200, { ok: true }) : reply(401, { code: "signed-out" });
  } catch (error) {
    logFailure("Sign-in not completed", error);
    return reply(502, { code: "failed" });
  }
}

export async function DELETE(request: Request) {
  if (!sameSite(request)) return reply(403, { code: "refused" });
  await endSession();
  return reply(200, { ok: true });
}
