"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

// Small month calendar that pops up above the panel clock (like Plasma's digital clock).
// A native popover: it closes on Esc or a click elsewhere. Weeks start on Monday.

const WEEKDAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const WEEKDAY_NAMES = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];

function monthGrid(year: number, month: number) {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7; // Monday = 0
  const days = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(offset).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const weeks: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

export default function Calendar({ id }: { id: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [today, setToday] = useState<Date | null>(null);
  const [view, setView] = useState<{ year: number; month: number } | null>(null);

  // Every time it opens, start at today's month.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onToggle = (e: Event) => {
      if ((e as ToggleEvent).newState !== "open") return;
      const now = new Date();
      setToday(now);
      setView({ year: now.getFullYear(), month: now.getMonth() });
    };
    el.addEventListener("toggle", onToggle);
    return () => el.removeEventListener("toggle", onToggle);
  }, []);

  const step = (delta: number) =>
    setView((v) => {
      if (!v) return v;
      const d = new Date(v.year, v.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });

  const isToday = (day: number) =>
    !!today && !!view && day === today.getDate() && view.month === today.getMonth() && view.year === today.getFullYear();
  const onCurrentMonth = !!today && !!view && view.month === today.getMonth() && view.year === today.getFullYear();
  const monthLabel = view ? new Date(view.year, view.month, 1).toLocaleDateString("de-DE", { month: "long", year: "numeric" }) : "";

  return (
    <div ref={ref} id={id} popover="auto" className="calendar" aria-label="Kalender">
      {today && view && (
        <div box-="round" shear-="top" className="calendar-box">
          <div className="flex justify-between">
            <span>{today.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</span>
          </div>
          <div className="calendar-nav">
            <button type="button" className="calendar-step" onClick={() => step(-1)} aria-label="Vorheriger Monat">
              <ChevronLeft size={14} aria-hidden="true" />
            </button>
            <strong aria-live="polite">{monthLabel}</strong>
            <button type="button" className="calendar-step" onClick={() => step(1)} aria-label="Nächster Monat">
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>
          <table className="calendar-grid">
            <thead>
              <tr>
                {WEEKDAYS.map((d, i) => (
                  <th key={d} scope="col" abbr={WEEKDAY_NAMES[i]}>
                    {d}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {monthGrid(view.year, view.month).map((week, w) => (
                <tr key={w}>
                  {week.map((day, d) => (
                    <td key={d} className={d >= 5 ? "calendar-weekend" : undefined}>
                      {day && (
                        <span className={isToday(day) ? "calendar-today" : undefined} aria-current={isToday(day) ? "date" : undefined}>
                          {day}
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="calendar-footer">
            <button type="button" className="calendar-step" onClick={() => step(0 - ((view.year - today.getFullYear()) * 12 + view.month - today.getMonth()))} disabled={onCurrentMonth}>
              heute
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
