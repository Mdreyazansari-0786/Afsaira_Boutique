import type { VisitCard } from "@/components/booking/visit-answers";
import type { Visit } from "@/lib/server/bookings";

const day = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", { timeZone: "UTC", weekday: "short", day: "numeric", month: "long" });
const at = (slot: { date: string; time: string }) => `${day(slot.date)}, ${slot.time}`;

/** An appointment with its dates in words, the same on the server and in the browser. */
export const visitCard = ({ asked, confirmed, proposed, ...visit }: Pick<Visit, "id" | "type" | "kind" | "status" | "label" | "open" | "asked" | "confirmed" | "proposed"> & Partial<Pick<Visit, "reference" | "note">>): VisitCard => ({
  id: visit.id, type: visit.type, kind: visit.kind, status: visit.status, label: visit.label, open: visit.open, reference: visit.reference ?? null, note: visit.note ?? null,
  asked: at(asked), confirmed: confirmed && at(confirmed), place: confirmed?.place || null, proposed: proposed && { when: at(proposed), by: proposed.by, note: proposed.note },
});
