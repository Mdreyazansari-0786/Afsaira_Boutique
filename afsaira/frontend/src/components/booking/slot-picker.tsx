"use client";

import { useEffect, useRef, useState } from "react";
import { errorId, Problem } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { TextButton } from "@/components/ui/text-link";
import { apiUrl } from "@/lib/api/address";
import { clock, type OpenDay, type VisitType } from "@/shared/booking/slots";

const part = (date: string, options: Intl.DateTimeFormatOptions) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", { timeZone: "UTC", ...options });

type Props = {
  type: VisitType; date: string; time: string; errors: Record<string, string>;
  onChange: (change: { date?: string; time?: string }) => void;
  /** Counts up when the times have to be read again, for example when one was just taken. */
  turn?: number; open?: boolean;
};

/** The days and times that are free now, read from the server. A time is only held once a request is saved. */
export function SlotPicker({ type, date, time, errors, onChange, turn = 0, open = true }: Props) {
  const [answer, setAnswer] = useState<{ key: string; days: OpenDay[] | null } | null>(null);
  const [again, setAgain] = useState(0);
  const key = `${type} ${turn} ${again}`;
  const change = useRef(onChange);
  const chosen = useRef({ date, time });
  useEffect(() => {
    change.current = onChange;
    chosen.current = { date, time };
  });
  useEffect(() => {
    if (!open) return;
    let gone = false;
    void fetch(apiUrl(`/stitching/slots?type=${type}`), { signal: AbortSignal.timeout(20_000) })
      .then(async (response) => (response.ok ? ((await response.json()) as { days: OpenDay[] }).days : null))
      .catch(() => null)
      .then((days) => {
        if (gone) return;
        setAnswer({ key, days });
        // A time that has gone in the meantime must not look chosen
        const { date, time } = chosen.current;
        const day = days?.find((d) => d.date === date);
        if (date && days && !day) change.current({ date: "", time: "" });
        else if (time && day && !day.times.some((t) => t.time === time && t.free)) change.current({ time: "" });
      });
    return () => {
      gone = true;
    };
  }, [type, key, open]);

  if (!open) return <p className="text-muted">The free days and times appear here once online booking is switched on.</p>;
  if (answer?.key !== key) return <p role="status" className="text-muted min-h-40">Looking up free times…</p>;
  if (!answer.days) return <Notice>We could not read the free times. <TextButton onClick={() => setAgain((n) => n + 1)}>Try again</TextButton></Notice>;
  if (!answer.days.length) return <Notice>There are no free times for this at the moment. Please choose the other option, or contact us.</Notice>;
  const { days } = answer;
  const day = days.find((d) => d.date === date);

  return (
    <div className="grid gap-8">
      <fieldset aria-describedby={errors.date ? errorId("date") : undefined} className="min-w-0">
        <legend className="mb-3 font-medium">Day</legend>
        <div className="days" data-invalid={errors.date ? "" : undefined}>
          {days.map((d, i) => (
            <label key={d.date} className="day">
              <input type="radio" name="date" value={d.date} checked={d.date === date} aria-invalid={errors.date && i === 0 ? true : undefined} onChange={() => onChange({ date: d.date, time: "" })} />
              <span aria-hidden="true">{part(d.date, { weekday: "short" })}<b>{part(d.date, { day: "numeric" })}</b>{part(d.date, { month: "short" })}</span>
              <span className="sr-only">{part(d.date, { weekday: "long", day: "numeric", month: "long" })}</span>
            </label>
          ))}
        </div>
        <Problem name="date" message={errors.date} />
      </fieldset>
      {day && (
        <fieldset aria-describedby={errors.time ? errorId("time") : undefined}>
          <legend className="mb-3 font-medium">Time <span className="text-muted font-normal">on {part(day.date, { weekday: "long", day: "numeric", month: "long" })}</span></legend>
          <div className="flex flex-wrap gap-2.5">
            {day.times.map((t, i) => (
              <label key={t.time} className="size">
                <input type="radio" name="time" value={t.time} checked={t.time === time} disabled={!t.free} aria-invalid={errors.time && i === 0 ? true : undefined} onChange={() => onChange({ time: t.time })} />
                <span>{clock(t.time)}{!t.free && <span className="sr-only">, taken</span>}</span>
              </label>
            ))}
          </div>
          <Problem name="time" message={errors.time} />
        </fieldset>
      )}
    </div>
  );
}
