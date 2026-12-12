import { useMemo, useState } from "react";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EventCard } from "./EventCard";
import type { EventRow } from "@/lib/events";

export function CalendarView({ events }: { events: EventRow[] }) {
  const first = events[0] ? new Date(events[0].starts_at) : new Date();
  const [month, setMonth] = useState(startOfMonth(first));
  const [picked, setPicked] = useState<Date | null>(events[0] ? first : null);

  const days = useMemo(
    () =>
      eachDayOfInterval({
        start: startOfWeek(startOfMonth(month)),
        end: endOfWeek(endOfMonth(month)),
      }),
    [month],
  );
  const on = (d: Date) => events.filter((e) => isSameDay(new Date(e.starts_at), d));
  const dayEvents = picked ? on(picked) : [];

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,420px)_1fr]">
      <div className="rounded-3xl border border-border bg-card p-5">
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full"
            onClick={() => setMonth((m) => addMonths(m, -1))}
            aria-label="Previous month"
          >
            <ChevronLeft className="size-4" />
          </Button>
          <p className="font-display text-lg font-semibold">{format(month, "MMMM yyyy")}</p>
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full"
            onClick={() => setMonth((m) => addMonths(m, 1))}
            aria-label="Next month"
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
        <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
            <span key={i}>{d}</span>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-7 gap-1">
          {days.map((d) => {
            const n = on(d).length;
            const sel = picked && isSameDay(d, picked);
            return (
              <button
                key={d.toISOString()}
                type="button"
                onClick={() => setPicked(d)}
                aria-label={`${format(d, "d MMMM")}, ${n} event${n === 1 ? "" : "s"}`}
                aria-pressed={!!sel}
                className={`relative grid aspect-square place-items-center rounded-xl text-sm transition-all ${
                  sel
                    ? "bg-stage font-bold text-primary-foreground shadow-glow"
                    : n
                      ? "bg-secondary font-semibold hover:bg-primary/20"
                      : "hover:bg-secondary/60"
                } ${isSameMonth(d, month) ? "" : "opacity-30"} ${isToday(d) && !sel ? "ring-1 ring-accent" : ""}`}
              >
                {format(d, "d")}
                {n > 0 && !sel && (
                  <span className="absolute bottom-1.5 size-1.5 rounded-full bg-accent" />
                )}
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <p className="font-display text-xl font-semibold">
          {picked ? format(picked, "EEEE, d MMMM") : "Pick a day"}
        </p>
        {dayEvents.length === 0 ? (
          <div className="mt-4 rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground">
            No shows on this day. Days with a dot have events.
          </div>
        ) : (
          <div className="mt-4 grid gap-6 sm:grid-cols-2">
            {dayEvents.map((e, i) => (
              <EventCard key={e.id} event={e} index={i} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
