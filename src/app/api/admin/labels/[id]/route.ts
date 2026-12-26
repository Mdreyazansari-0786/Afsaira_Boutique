import { may, identify } from "@/lib/server/admin/staff";
import { parcelLabel } from "@/lib/server/parcels";
import { logFailure } from "@/lib/server/request";
import { Refused } from "@/lib/server/shiprocket";

const page = (status: number, text: string) => new Response(text, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });

/** Opens the shipping label. It shows a customer's address, so the link to it is never stored. */
export async function GET(_: Request, { params }: RouteContext<"/api/admin/labels/[id]">) {
  try {
    const { staff } = await identify();
    if (!staff || !may(staff, "orders")) return page(404, "Not found.");
    const link = await parcelLabel((await params).id);
    return link ? new Response(null, { status: 303, headers: { Location: link, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } }) : page(404, "There is no label for this order.");
  } catch (error) {
    if (error instanceof Refused) return page(409, `Shiprocket did not make the label: ${error.message}`);
    logFailure("Label not made", error);
    return page(502, "The label could not be made. Try again in a minute.");
  }
}
