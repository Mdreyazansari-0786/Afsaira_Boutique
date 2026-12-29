// Made by `npm run share` in the backend. Change it there: src/shared/booking/slots.ts
import type { Settings } from "@/shared/settings";

/** When somebody can come to the store, or be visited at home. Shared by the form, the staff pages and the server. */

export const visitTypes = {
  store: { label: "Visit AFSAIRA store", text: "Come to the store. See fabrics, talk about your design and have everything noted down for you." },
  home: { label: "Book a home appointment", text: "We come to you with fabrics and ideas, within our service area." },
} as const;
export type VisitType = keyof typeof visitTypes;
export const isVisitType = (value: unknown): value is VisitType => typeof value === "string" && Object.hasOwn(visitTypes, value);

type Booking = Settings["booking"];
/** How many appointments hold each time, by slotKey. */
export type Taken = Record<string, number>;
export const slotKey = (type: VisitType, date: string, time: string) => `${type}_${date}_${time.replace(":", "")}`;

const DAY = 864e5;
const HOUR = 36e5;
/** The moment a time begins. India has one time zone and no summer time. */
export const startOf = (date: string, time: string) => Date.parse(`${date}T${time}:00+05:30`);
const dayInIndia = (at: number) => new Date(at + 5.5 * HOUR).toISOString().slice(0, 10);
const weekday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();

/** Whether a customer may ask for this time, leaving aside whether it is taken. */
export function isOffered(booking: Booking, type: VisitType, date: string, time: string, now = Date.now()) {
  const { open, days, times } = booking[type];
  return open && days.includes(weekday(date)) && times.includes(time) && !booking.closed.includes(date)
    && startOf(date, time) >= now + booking.notice * HOUR && date <= dayInIndia(now + booking.daysAhead * DAY);
}

export type OpenDay = { date: string; times: { time: string; free: boolean }[] };
/** Every day with at least one time that is still free. */
export function openDays(booking: Booking, type: VisitType, taken: Taken, now = Date.now()): OpenDay[] {
  const list: OpenDay[] = [];
  for (let i = 0; i <= booking.daysAhead; i += 1) {
    const date = dayInIndia(now + i * DAY);
    const times = booking[type].times
      .filter((time) => isOffered(booking, type, date, time, now))
      .map((time) => ({ time, free: (taken[slotKey(type, date, time)] ?? 0) < booking[type].atOnce }));
    if (times.some((t) => t.free)) list.push({ date, times });
  }
  return list;
}
export const lastDay = (booking: Booking, now = Date.now()) => dayInIndia(now + booking.daysAhead * DAY);

/** 14:30 becomes 2:30 pm. */
export const clock = (time: string) => {
  const [hours = 0, minutes = 0] = time.split(":").map(Number);
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${hours < 12 ? "am" : "pm"}`;
};
