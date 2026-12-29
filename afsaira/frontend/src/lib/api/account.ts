import "server-only";
import type { EnquirySummary, EnquiryView, Receipt, ShopOrder, ShopOrderRow, Visit } from "./contract";
import { ask } from "./server";

/** What a signed-in customer finds in their account. The server only ever answers with their own. */

const id = encodeURIComponent;
export const listShopOrders = async () => (await ask<{ orders: ShopOrderRow[] }>("/orders/my"))?.orders ?? [];
export const getShopOrder = async (order: string) => (await ask<{ order: ShopOrder }>(`/orders/${id(order)}?own=true`))?.order ?? null;
export const listEnquiries = async () => (await ask<{ enquiries: EnquirySummary[] }>("/account/enquiries"))?.enquiries ?? [];
export const getEnquiry = async (enquiry: string) => (await ask<{ enquiry: EnquiryView }>(`/account/enquiries/${id(enquiry)}`))?.enquiry ?? null;
export const getReceipt = async (order: string, payment: string) => (await ask<{ receipt: Receipt }>(`/account/receipts/${id(order)}/${id(payment)}`))?.receipt ?? null;
export const listAppointments = async () => (await ask<{ bookings: Visit[] }>("/stitching/bookings/my"))?.bookings ?? [];
