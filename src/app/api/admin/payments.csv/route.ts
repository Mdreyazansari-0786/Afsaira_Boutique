import { paymentsSince } from "@/lib/server/admin/orders";
import { identify, may } from "@/lib/server/admin/staff";

/** Quoted, and with formulas disarmed: a spreadsheet would run text that starts with = + - or @. */
const cell = (value: string | number) => {
  const text = String(value);
  return `"${(typeof value === "string" && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`;
};

/** All payments since a day, to open in a spreadsheet. */
export async function GET(request: Request) {
  const { staff } = await identify();
  if (!staff || !may(staff, "money")) return new Response(null, { status: 404 });
  const since = new URL(request.url).searchParams.get("since") ?? "";
  const rows = await paymentsSince(/^\d{4}-\d{2}-\d{2}$/.test(since) ? since : "2020-01-01", 10_000);
  const lines = [
    ["Date", "Reference", "Customer", "Received or refunded", "Amount in rupees", "Paid by", "Receipt", "Test", "Note", "Recorded by", "Crossed out because"],
    ...rows.map((p) => [p.paidOn, p.reference, p.name, p.kind === "received" ? "Received" : "Refunded", p.kind === "received" ? p.amount : -p.amount, p.method, p.receipt, p.test ? "Test" : "", p.note ?? "", p.by, p.voided ?? ""]),
  ];
  return new Response(`\uFEFF${lines.map((line) => line.map(cell).join(",")).join("\r\n")}\r\n`, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="afsaira-payments.csv"', "Cache-Control": "no-store" },
  });
}
