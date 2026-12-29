// Made by `npm run share` in the backend. Change it there: src/shared/admin/areas.ts
/** What a member of staff can be allowed to do. Owners can do everything. */
export const areas = {
  enquiries: { label: "Requests", text: "Bookings, appointments, quotations, questions and customers" },
  orders: { label: "Orders", text: "Shop orders, production and delivery" },
  money: { label: "Money", text: "Payments and reports" },
  website: { label: "Website", text: "Products, stock, gallery and homepage" },
} as const;
export type Area = keyof typeof areas;
export const areaIds = Object.keys(areas) as Area[];

type Link = { label: string; href: string; need?: readonly Area[]; owner?: boolean };

/** The menu. Hiding a link is only a convenience: the server checks every request again. */
export const adminNav: { title: string; links: Link[] }[] = [
  { title: "Today", links: [{ label: "Overview", href: "/admin" }, { label: "Notifications", href: "/admin/notifications" }] },
  {
    title: "Ready to wear",
    links: [
      { label: "Products", href: "/admin/products", need: ["website"] },
      { label: "Categories", href: "/admin/categories", need: ["website"] },
      { label: "Orders", href: "/admin/orders", need: ["orders", "money"] },
      { label: "Delivery", href: "/admin/delivery", need: ["orders"] },
    ],
  },
  {
    title: "Custom stitching",
    links: [
      { label: "Bookings", href: "/admin/appointments", need: ["enquiries"] },
      { label: "Designs and requests", href: "/admin/enquiries", need: ["enquiries"] },
      { label: "Quotations", href: "/admin/quotations", need: ["enquiries"] },
      { label: "Production", href: "/admin/production", need: ["orders"] },
      { label: "Availability", href: "/admin/availability", need: ["enquiries"] },
    ],
  },
  {
    title: "Customers",
    links: [
      { label: "Customers", href: "/admin/customers", need: ["enquiries", "orders"] },
      { label: "Questions", href: "/admin/questions", need: ["enquiries"] },
      { label: "Sent messages", href: "/admin/messages", need: ["enquiries", "orders"] },
    ],
  },
  {
    title: "Website",
    links: [
      { label: "Gallery", href: "/admin/gallery", need: ["website"] },
      { label: "Homepage", href: "/admin/homepage", need: ["website"] },
    ],
  },
  {
    title: "Money",
    links: [
      { label: "Payments", href: "/admin/payments", need: ["money"] },
      { label: "Reports", href: "/admin/reports", need: ["money"] },
    ],
  },
  {
    title: "Settings",
    links: [
      { label: "Settings", href: "/admin/settings", owner: true },
      { label: "Staff", href: "/admin/staff", owner: true },
      { label: "Set-up", href: "/admin/setup", owner: true },
    ],
  },
];

export const navFor = (staff: { role: string; areas: readonly Area[] }) =>
  adminNav
    .map(({ title, links }) => ({
      title,
      links: links
        .filter((l) => staff.role === "owner" || (!l.owner && (!l.need || l.need.some((area) => staff.areas.includes(area)))))
        .map(({ label, href }) => ({ label, href })),
    }))
    .filter((group) => group.links.length > 0);
