import { randomUUID } from "node:crypto";
import { identify, may } from "@/lib/server/admin/staff";
import { filmTicket } from "@/lib/server/film";
import { reply, sameSite } from "@/lib/server/request";
import { env } from "@/lib/server/services";

/** A ticket for sending one film straight to Cloudinary. The secret itself never leaves the server. */
export async function POST(request: Request) {
  if (!sameSite(request)) return reply(403, { code: "refused" });
  const { state, staff } = await identify();
  if (state === "signed-out") return reply(401, { code: "signed-out" });
  if (!staff) return reply(404, { code: "not-found" });
  if (!may(staff, "website")) return reply(403, { code: "not-allowed" });
  if (!env("CLOUDINARY_URL")) return reply(503, { code: "closed" });
  return reply(200, filmTicket(randomUUID()));
}
