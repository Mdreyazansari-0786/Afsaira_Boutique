import { actionShapes, type ActionData, type ActionName } from "@/shared/admin/shapes";
import * as enquiries from "./enquiries";
import * as messages from "./messages";
import * as orders from "./orders";
import * as privacy from "./privacy";
import { check, refuse } from "../../http/checks";
import { addStaff, may, removeStaff, type Need, type Staff } from "./staff";
import * as visits from "./visits";
import { dropPoster, setFilm } from "../film";
import * as parcels from "../parcels";
import { checkPayment } from "../refunds";
import { finishQuestion, removeQuestion } from "../questions";
import * as categories from "../categories";
import { seeAlert } from "../alerts";
import * as showcase from "../showcase";
import { saveSettings } from "../site-settings";

type Entry<N extends ActionName> = { need: Exclude<Need, undefined>; run: (staff: Staff, data: ActionData<N>) => Promise<string> };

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
  "category.add": { need: "website", run: categories.addCategory },
  "category.edit": { need: "website", run: categories.editCategory },
  "category.order": { need: "website", run: categories.orderCategories },
  "category.remove": { need: "website", run: categories.removeCategory },
  "alert.seen": { need: ["enquiries", "orders", "money", "website"], run: seeAlert },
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

/** Checks that this person may make the change, then every field, and only then does it. */
export async function runAction(staff: Staff, action: string, data: unknown) {
  if (!Object.hasOwn(actions, action)) refuse(400, "unreadable");
  const name = action as ActionName;
  if (!may(staff, actions[name].need)) refuse(403, "not-allowed");
  return (actions[name] as Entry<ActionName>).run(staff, check(actionShapes[name], data) as never);
}
