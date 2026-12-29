/**
 * What the API answers, for whoever calls it. `npm run share` writes these out
 * in full as frontend/src/lib/api/contract.ts, so that the website is checked
 * against the real answers without needing any code from here.
 */
import type { listActivity } from "./services/activity";
import type { getCustomerForStaff, getEnquiryForStaff, listAccounts, listDrafts, listEnquiriesForStaff, listQuotations, usualTerms } from "./services/admin/enquiries";
import type { listMessages } from "./services/admin/messages";
import type { getOrderForStaff, listOrders, listPayments, report } from "./services/admin/orders";
import type { setupStatus } from "./services/admin/setup";
import type { listStaff, Staff as StaffMember } from "./services/admin/staff";
import type { listOpenVisits, VisitRow as Row } from "./services/admin/visits";
import type { listAlerts } from "./services/alerts";
import type { Visit as CustomerVisit } from "./services/bookings";
import type { listCategoriesForStaff } from "./services/categories";
import type { dashboard } from "./services/dashboard";
import type { EnquirySummary as Summary, EnquiryView as View, QuotationView as QuotationSeen, Tracking as Tracked } from "./services/orders";
import type { readParcel } from "./services/parcels";
import type { Checkout as OpenCheckout } from "./services/payments";
import type { listQuestions } from "./services/questions";
import type { Money as Payment, Receipt as PaymentReceipt } from "./services/receipts";
import type { Customer as SignedIn } from "./services/session";
import type { getShopOrder, listShopOrders } from "./services/shop";
import type { getProductForStaff, listGallery, listProducts } from "./services/showcase";
import type { readSettings } from "./services/site-settings";
import type { SettingName, Settings } from "@/shared/settings";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Result<F extends (...args: any[]) => Promise<unknown>> = NonNullable<Awaited<ReturnType<F>>>;

export type Customer = Omit<SignedIn, "signedInAt">;
export type Staff = StaffMember & { alerts: number };
export type Activity = Result<typeof listActivity>["entries"][number];

export type EnquirySummary = Summary;
export type EnquiryView = View;
export type QuotationView = QuotationSeen;
export type Visit = CustomerVisit;
export type Tracking = Tracked;
export type Checkout = OpenCheckout;
export type Money = Payment;
export type Receipt = PaymentReceipt;
export type ShopOrderRow = Result<typeof listShopOrders>[number];
export type ShopOrder = Result<typeof getShopOrder>;

export type Dashboard = Result<typeof dashboard>;
export type EnquiryRow = Result<typeof listEnquiriesForStaff>["rows"][number];
export type StaffEnquiry = Result<typeof getEnquiryForStaff>;
export type QuotationRow = Result<typeof listQuotations>["rows"][number];
export type DraftRow = Result<typeof listDrafts>[number];
export type UsualTerms = Result<typeof usualTerms>;
export type AccountRow = Result<typeof listAccounts>["rows"][number];
export type StaffCustomer = Result<typeof getCustomerForStaff>;
export type OrderRow = Result<typeof listOrders>["rows"][number];
export type StaffOrder = Result<typeof getOrderForStaff>;
export type Parcel = NonNullable<ReturnType<typeof readParcel>>;
export type PaymentRow = Result<typeof listPayments>["rows"][number];
export type Report = Result<typeof report>;
export type VisitRow = Row;
export type OpenVisits = Result<typeof listOpenVisits>;
export type QuestionRow = Result<typeof listQuestions>["rows"][number];
export type MessageRow = Result<typeof listMessages>["rows"][number];
export type Alert = Result<typeof listAlerts>[number];
export type GalleryRow = Result<typeof listGallery>[number];
export type ProductRow = Result<typeof listProducts>[number];
export type StaffProduct = Result<typeof getProductForStaff>;
export type CategoryRow = Result<typeof listCategoriesForStaff>[number];
export type Colleague = Result<typeof listStaff>[number];
export type Setup = Result<typeof setupStatus>;
export type SavedSettings = { [N in SettingName]: Settings[N] & { saved: Result<typeof readSettings>["saved"] } };
