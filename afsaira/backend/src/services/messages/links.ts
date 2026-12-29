import type { About } from "./queue";

/** Where staff find what a message is about. */
export const adminPage = (kind: About["kind"], id: string, event = "") =>
  kind === "visit" || event.startsWith("staff-visit") ? "/admin/appointments" : kind === "question" ? "/admin/questions" : kind === "customer" ? `/admin/customers/${id}` : `/admin/${kind === "shop" ? "orders" : "enquiries"}/${id}`;
