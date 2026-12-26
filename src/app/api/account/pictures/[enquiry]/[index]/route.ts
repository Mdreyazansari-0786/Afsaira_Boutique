import { pictureLink } from "@/lib/server/orders";
import { getCustomer } from "@/lib/server/session";

/** Shows customers their own pictures, through a link that soon stops working. */
export async function GET(_request: Request, { params }: RouteContext<"/api/account/pictures/[enquiry]/[index]">) {
  const { enquiry, index } = await params;
  const customer = await getCustomer();
  const link = customer && (await pictureLink(customer.uid, enquiry, Number(index)));
  if (!link) return new Response(null, { status: 404 });
  return new Response(null, { status: 302, headers: { Location: link, "Cache-Control": "private, max-age=60" } });
}
