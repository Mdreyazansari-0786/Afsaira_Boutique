import "server-only";
import { cache } from "react";
import type { EnquiryViewName, OrderViewName, QuotationViewName } from "@/shared/admin/views";
import type { OrderState } from "@/shared/orders/stages";
import type {
  AccountRow, Activity, Alert, CategoryRow, Colleague, Dashboard, DraftRow, EnquiryRow, GalleryRow, MessageRow, OpenVisits, OrderRow, PaymentRow, ProductRow, QuestionRow,
  QuotationRow, Receipt, Report, SavedSettings, Setup, StaffCustomer, StaffEnquiry, StaffOrder, StaffProduct, UsualTerms, VisitRow,
} from "./contract";
import { ask, query } from "./server";

/** What the admin pages show. The server checks for each request who asks and what they may see. */

const id = encodeURIComponent;
async function need<T>(path: string): Promise<T> {
  const answer = await ask<T>(path);
  if (!answer) throw new Error(`The AFSAIRA server knows no ${path}. Is it an older version?`);
  return answer;
}
type List<T> = { rows: T[]; more: string | null };
type Payments = "off" | "test" | "live";

export const readDashboard = () => need<Dashboard>("/admin/dashboard");

export const listOrders = (view: OrderViewName, after?: string) => need<List<OrderRow>>(`/admin/orders${query({ view, after })}`);
export const searchOrders = async (search: string) => (await need<List<OrderRow>>(`/admin/orders${query({ search })}`)).rows;
export const ordersAt = async (stages: readonly OrderState[]) => (await need<{ rows: OrderRow[] }>(`/admin/orders/at${query({ stages: stages.join(",") })}`)).rows;
/** `courier`, `payments` and `razorpay` say which services are connected, for the buttons on the page. */
export const getOrderForStaff = (order: string) => ask<{ order: StaffOrder; courier: boolean; payments: Payments; razorpay: Payments }>(`/admin/orders/${id(order)}`);
export const getReceipt = async (order: string, payment: string) => (await ask<{ receipt: Receipt }>(`/admin/receipts/${id(order)}/${id(payment)}`))?.receipt ?? null;
export const listPayments = (after?: string) => need<List<PaymentRow> & { mode: Payments }>(`/admin/payments${query({ after })}`);
export const report = async (months: number) => (await need<{ report: Report }>(`/admin/reports${query({ months })}`)).report;

export const listOpenVisits = () => need<OpenVisits>("/admin/stitching/bookings");
export const listPastVisits = (after?: string) => need<List<VisitRow>>(`/admin/stitching/bookings${query({ view: "past", after })}`);
export const listEnquiriesForStaff = (view: EnquiryViewName, after?: string) => need<List<EnquiryRow>>(`/admin/enquiries${query({ view, after })}`);
export const searchEnquiries = async (search: string) => (await need<List<EnquiryRow>>(`/admin/enquiries${query({ search })}`)).rows;
export const getEnquiryForStaff = (enquiry: string) => ask<{ enquiry: StaffEnquiry; usual: UsualTerms; whatsapp: boolean }>(`/admin/enquiries/${id(enquiry)}`);
export const listQuotations = (view: QuotationViewName | "drafts", after?: string) => need<List<QuotationRow> & { drafts: DraftRow[]; usual: UsualTerms }>(`/admin/quotations${query({ view, after })}`);
export const listQuestions = (done: boolean, after?: string) => need<List<QuestionRow>>(`/admin/questions${query({ done, after })}`);

export const listAccounts = (after?: string) => need<List<AccountRow>>(`/admin/customers${query({ after })}`);
export const listGuests = async () => (await need<List<AccountRow>>("/admin/customers?view=guests")).rows;
export const searchCustomers = async (search: string) => (await need<List<AccountRow>>(`/admin/customers${query({ search })}`)).rows;
export const getCustomerForStaff = async (customer: string) => (await ask<{ customer: StaffCustomer }>(`/admin/customers/${id(customer)}`))?.customer ?? null;

export const listProducts = async () => (await need<{ products: ProductRow[] }>("/admin/products")).products;
export const getProductForStaff = async (product: string) => (await ask<{ product: StaffProduct }>(`/admin/products/${id(product)}`))?.product ?? null;
export const listCategories = async () => (await need<{ categories: CategoryRow[] }>("/admin/categories")).categories;
export const listGallery = () => need<{ pictures: GalleryRow[]; settings: SavedSettings["gallery"] }>("/admin/gallery");

export const listAlerts = async (unseen: boolean) => (await need<{ notifications: Alert[] }>(`/admin/notifications${query({ unseen })}`)).notifications;
export const listMessages = (failed: boolean, after?: string) =>
  need<List<MessageRow> & { ways: { email: boolean; whatsapp: boolean; n8n: boolean; staff: number } }>(`/admin/messages${query({ show: failed && "failed", after })}`);
type AdminSettings = Omit<SavedSettings, "categories">;
const readAll = cache(() => need<{ settings: AdminSettings; payments: Payments }>("/admin/settings"));
/** Straight from the database, where the public pages may be a minute behind. */
export const readSettings = async <N extends keyof AdminSettings>(name: N): Promise<AdminSettings[N]> => (await readAll()).settings[name];
export const paymentsMode = async () => (await readAll()).payments;
export const listStaff = async () => (await need<{ staff: Colleague[] }>("/admin/staff")).staff;
export const listActivity = (after?: string) => need<{ entries: Activity[]; more: string | null }>(`/admin/activity${query({ after })}`);
export const setupStatus = () => need<Setup>("/admin/setup");
