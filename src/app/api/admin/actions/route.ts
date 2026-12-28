import type { Area } from "@/lib/admin/areas";
import { actionShapes, type ActionData, type ActionName } from "@/lib/admin/shapes";
import { fieldErrors } from "@/lib/orders/schema";
import * as enquiries from "@/lib/server/admin/enquiries";
import * as messages from "@/lib/server/admin/messages";
import * as orders from "@/lib/server/admin/orders";
import * as privacy from "@/lib/server/admin/privacy";
import { addStaff, identify, may, removeStaff, type Staff } from "@/lib/server/admin/staff";
import * as visits from "@/lib/server/admin/visits";
import { dropPoster, setFilm } from "@/lib/server/film";
import * as parcels from "@/lib/server/parcels";
import { checkPayment } from "@/lib/server/refunds";
import { logFailure, readJson, reply, sameSite } from "@/lib/server/request";
import { finishQuestion, removeQuestion } from "@/lib/server/questions";
import * as showcase from "@/lib/server/showcase";
import { saveSettings } from "@/lib/server/site-settings";

type Entry<N extends ActionName> = { need: Area | readonly Area[] | "owner"; run: (staff: Staff, data: ActionData<N>) => Promise<string> };

/** Every change staff can make, with the area it needs. */
const actions: { [N in ActionName]: Entry<N> } = {
  "enquiry.status": { need: "enquiries", run: enquiries.setEnquiryStatus },
  "enquiry.ask": { need: "enquiries", run: enquiries.askCustomer },
  "enquiry.answer": { need: "enquiries", run: enquiries.answerForCustomer },
  "enquiry.note": { need: "enquiries", run: enquiries.saveEnquiryNote },
  "enquiry.no-whatsapp": { need: "enquiries", run: enquiries.stopWhatsApp },
  "quotation.draft": { need: "enquiries", run: enquiries.saveDraft },
  "quotation.discard": { need: "enquiries", run: enquiries.dropDraft },
  "quotation.send": { need: "enquiries", run: enquiries.sendQuotation },
  "quotation.usual": { need: "owner", run: enquiries.saveUsualTerms },
  "appointment.confirm": { need: "enquiries", run: visits.confirmAppointment },
  "appointment.propose": { need: "enquiries", run: visits.proposeAppointment },
  "appointment.finish": { need: "enquiries", run: visits.finishAppointment },
  "question.done": { need: "enquiries", run: finishQuestion },
  "question.remove": { need: "owner", run: removeQuestion },
  "order.stage": { need: "orders", run: orders.setStage },
  "order.quality": { need: "orders", run: orders.checkQuality },
  "order.release": { need: "money", run: orders.releaseBalance },
  "order.dispatch": { need: "orders", run: orders.dispatchOrder },
  "order.date": { need: "orders", run: orders.setExpectedDate },
  "order.note": { need: ["orders", "money"], run: orders.saveOrderNote },
  "order.cancel": { need: "orders", run: orders.cancelOrder },
  "order.waive": { need: "money", run: orders.waiveAdvance },
  "payment.add": { need: "money", run: orders.addPayment },
  "payment.void": { need: "money", run: orders.voidPayment },
  "payment.check": { need: "money", run: checkPayment },
  "parcel.quote": { need: "orders", run: parcels.quoteParcel },
  "parcel.book": { need: "orders", run: parcels.bookParcel },
  "parcel.pickup": { need: "orders", run: parcels.pickUpParcel },
  "parcel.check": { need: "orders", run: parcels.checkParcel },
  "parcel.cancel": { need: "orders", run: parcels.cancelParcel },
  "message.retry": { need: ["enquiries", "orders"], run: messages.retryMessage },
  "message.drop": { need: ["enquiries", "orders"], run: messages.dropMessage },
  "gallery.edit": { need: "website", run: showcase.editGallery },
  "products.edit": { need: "website", run: showcase.editProduct },
  "products.stock": { need: "website", run: showcase.setStock },
  "picture.edit": { need: "website", run: showcase.editPicture },
  "picture.order": { need: "website", run: showcase.orderPictures },
  "picture.remove": { need: "website", run: showcase.removePicture },
  "showcase.order": { need: "website", run: showcase.orderItems },
  "homepage.film": { need: "website", run: setFilm },
  "homepage.poster-off": { need: "website", run: dropPoster },
  "settings.homepage": { need: "website", run: (staff, values) => saveSettings(staff, "homepage", values) },
  "settings.gallery": { need: "website", run: (staff, values) => saveSettings(staff, "gallery", values) },
  "settings.booking": { need: "enquiries", run: (staff, values) => saveSettings(staff, "booking", values) },
  "settings.areas": { need: "owner", run: (staff, values) => saveSettings(staff, "areas", values) },
  "settings.store": { need: "owner", run: (staff, values) => saveSettings(staff, "store", values) },
  "settings.shop": { need: "owner", run: (staff, values) => saveSettings(staff, "shop", values) },
  "settings.notifications": { need: "owner", run: (staff, values) => saveSettings(staff, "notifications", values) },
  "showcase.publish": { need: "website", run: showcase.publishItem },
  "showcase.first": { need: "website", run: showcase.showFirst },
  "showcase.remove": { need: "website", run: showcase.removeItem },
  "staff.add": { need: "owner", run: addStaff },
  "staff.remove": { need: "owner", run: removeStaff },
  "privacy.erase": { need: "owner", run: privacy.eraseEnquiry },
  "privacy.close": { need: "owner", run: privacy.closeAccount },
};

export async function POST(request: Request) {
  if (!sameSite(request)) return reply(403, { code: "refused" });
  try {
    const { state, staff } = await identify();
    if (state === "signed-out") return reply(401, { code: "signed-out" });
    if (!staff) return reply(404, { code: "not-found" });

    const body = await readJson(request, 20_000);
    if (typeof body !== "object" || body === null || !("action" in body)) return reply(400, { code: "unreadable" });
    const { action, ...data } = body as { action: unknown };
    if (typeof action !== "string" || !Object.hasOwn(actions, action)) return reply(400, { code: "unreadable" });
    const name = action as ActionName;
    if (!may(staff, actions[name].need)) return reply(403, { code: "not-allowed" });

    const parsed = actionShapes[name].safeParse(data);
    if (!parsed.success) return reply(422, { code: "invalid", errors: fieldErrors(parsed.error) });
    const result = await (actions[name] as Entry<ActionName>).run(staff, parsed.data as never);
    return result === "saved" ? reply(200, { ok: true }) : reply(result === "not-found" ? 404 : 409, { code: result });
  } catch (error) {
    logFailure("Staff change not saved", error);
    return reply(502, { code: "failed" });
  }
}
