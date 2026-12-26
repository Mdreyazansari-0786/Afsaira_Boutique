/** What a member of staff can be allowed to do. Owners can do everything. */
export const areas = {
  enquiries: { label: "Enquiries", text: "Enquiries, quotations, measurements, appointments and customers" },
  orders: { label: "Orders", text: "Orders, production and delivery" },
  money: { label: "Money", text: "Payments and reports" },
  website: { label: "Website", text: "Gallery and catalogue" },
} as const;
export type Area = keyof typeof areas;
export const areaIds = Object.keys(areas) as Area[];

type Link = { label: string; href: string; need?: readonly Area[]; owner?: boolean };

/** The menu. Hiding a link is only a convenience: every page checks again. */
export const adminNav: { title: string; links: Link[] }[] = [
  { title: "Today", links: [{ label: "Overview", href: "/admin" }] },
  {
    title: "Requests",
    links: [
      { label: "Enquiries", href: "/admin/enquiries", need: ["enquiries"] },
      { label: "Quotations", href: "/admin/quotations", need: ["enquiries"] },
      { label: "Appointments", href: "/admin/appointments", need: ["enquiries"] },
      { label: "Measurements", href: "/admin/measurements", need: ["enquiries"] },
      { label: "Customers", href: "/admin/customers", need: ["enquiries"] },
      { label: "Messages", href: "/admin/messages", need: ["enquiries", "orders"] },
    ],
  },
  {
    title: "Orders",
    links: [
      { label: "Orders", href: "/admin/orders", need: ["orders", "money"] },
      { label: "Production", href: "/admin/production", need: ["orders"] },
      { label: "Delivery", href: "/admin/delivery", need: ["orders"] },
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
    title: "Website",
    links: [
      { label: "Gallery", href: "/admin/gallery", need: ["website"] },
      { label: "Catalogue", href: "/admin/catalogue", need: ["website"] },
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
