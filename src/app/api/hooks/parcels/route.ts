import { parcelNews } from "@/lib/server/parcels";
import { logFailure, readRaw, reply, sameSecret } from "@/lib/server/request";
import { courierService } from "@/lib/server/services";

/**
 * Shiprocket tells us here how a parcel is doing. It does not accept an address
 * with its own name in it, which is why this one is called "parcels".
 */
export async function POST(request: Request) {
  if (!sameSecret(request.headers.get("x-api-key"), courierService()?.webhookKey)) return reply(401, { code: "refused" });
  const raw = await readRaw(request);
  if (raw === null) return reply(413, { code: "too-large" });
  try {
    const { awb, shipment_status_id: status, scans } = JSON.parse(raw) as { awb?: string | number; shipment_status_id?: number | string; scans?: { date?: string }[] | null };
    const at = (Array.isArray(scans) ? scans : []).map((scan) => String(scan?.date ?? "")).sort().at(-1) || null;
    // An unknown parcel is fine: saving the webhook in Shiprocket sends a made-up one
    if (awb && Number.isInteger(Number(status))) await parcelNews(String(awb).slice(0, 60), Number(status), at);
    return reply(200, { ok: true });
  } catch (error) {
    logFailure("Parcel news not handled", error);
    return reply(500, { code: "failed" });
  }
}
