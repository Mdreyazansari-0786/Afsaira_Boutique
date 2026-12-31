/** One small drawing for each page of the admin menu, by its address. */
const drawings: Record<string, string> = {
  "/admin": "M4 11.5 12 4.5l8 7M6 10v9.5h12V10M10 19.5V14h4v5.5",
  "/admin/notifications": "M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15ZM10 20.5h4",
  "/admin/products": "M8.5 4 4 7l2 4 2-1v10h8V10l2 1 2-4-4.5-3a3.5 3.5 0 0 1-7 0Z",
  "/admin/categories": "M4.5 4.5h6v6h-6ZM13.5 4.5h6v6h-6ZM4.5 13.5h6v6h-6ZM13.5 13.5h6v6h-6Z",
  "/admin/orders": "M5.25 8.5h13.5l1 11.75H4.25ZM8.75 10.75V7a3.25 3.25 0 0 1 6.5 0v3.75",
  "/admin/delivery": "M3 6.5h11v10H3ZM14 10h4l3 3.25v3.25h-7M7 16.5v2.5M17.5 16.5v2.5",
  "/admin/appointments": "M4.5 6h15v14h-15ZM4.5 10.5h15M8.5 3.5V7M15.5 3.5V7M9 15.25l2 2 4-4",
  "/admin/enquiries": "M4.5 19.5 6 14 16.5 3.5l4 4L10 18ZM13.75 6.25l4 4",
  "/admin/quotations": "M6 3.5h9l3.5 3.5v13.5H6ZM9.5 9h5M9.5 12h5M11 12c3 0 3 4-1.5 4l4 2.5",
  "/admin/production": "M19.5 4.5 8 16M19.5 19.5 8 8M5.5 5.5a2.5 2.5 0 1 1 0 .1M5.5 18.5a2.5 2.5 0 1 1 0 .1",
  "/admin/availability": "M12 4a8 8 0 1 0 .01 0ZM12 8v4.25l3 2",
  "/admin/customers": "M9 11.5a3.25 3.25 0 1 0-.01 0ZM3 19.5c.6-3.2 2.8-5 6-5s5.4 1.8 6 5M15.5 5.3a3.25 3.25 0 0 1 0 6M17.5 14.9c1.9.7 3.1 2.2 3.5 4.6",
  "/admin/questions": "M4 5h16v11.5h-9L6.5 20v-3.5H4ZM10 9.25a2 2 0 1 1 2.75 1.85c-.5.25-.750.5-.750 1M12 13.9v.1",
  "/admin/messages": "M3.5 6h17v12.5h-17ZM3.5 7l8.5 6.5L20.5 7",
  "/admin/gallery": "M4 5h16v14H4ZM4 16l5-5 4 4 2.5-2.5L20 17M15.5 9v.1",
  "/admin/homepage": "M3.5 5h17v11.5h-17ZM8.5 20h7M12 16.5V20",
  "/admin/payments": "M7 4.5h10M7 8.5h10M9 4.5c6 0 6 8 0 8H7l7.5 7.5",
  "/admin/reports": "M4 20h16M7 16.5v-5M12 16.5v-10M17 16.5v-7",
  "/admin/settings": "M4 7h9M17 7h3M4 17h3M11 17h9M13 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
  "/admin/staff": "M12 11.5a3.5 3.5 0 1 0-.010 0ZM5 20c.7-3.7 3.3-5.5 7-5.5s6.3 1.8 7 5.5",
  "/admin/setup": "M9 4v5M15 4v5M6.5 9h11v3a5.5 5.5 0 0 1-11 0ZM12 17.5V21",
};

export function NavIcon({ href, className = "size-5" }: { href: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`shrink-0 ${className}`}>
      <path d={drawings[href] ?? "M5 12h14"} />
    </svg>
  );
}
