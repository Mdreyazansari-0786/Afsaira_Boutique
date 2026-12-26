import { pictureLinkForStaff } from "@/lib/server/admin/enquiries";
import { identify, may } from "@/lib/server/admin/staff";

/** A customer's reference picture, for staff who handle enquiries or orders. */
export async function GET(_request: Request, { params }: RouteContext<"/api/admin/pictures/[enquiry]/[index]">) {
  const { enquiry, index } = await params;
  const { staff } = await identify();
  const link = staff && may(staff, ["enquiries", "orders"]) ? await pictureLinkForStaff(enquiry, Number(index)) : null;
  if (!link) return new Response(null, { status: 404 });
  return new Response(null, { status: 302, headers: { Location: link, "Cache-Control": "private, max-age=60" } });
}
