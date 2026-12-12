import { Link } from "@tanstack/react-router";
import { MapPin, Flame } from "lucide-react";
import { canBook } from "@/lib/booking-rules";
import { eventImage, formatEventDate, formatINR, type EventRow } from "@/lib/events";
import { BookDialog } from "./BookDialog";
import { SeatMeter } from "./SeatMeter";

export function EventCard({ event, index = 0 }: { event: EventRow; index?: number }) {
  const month = formatEventDate(event.starts_at, { month: "short" });
  const day = formatEventDate(event.starts_at, { day: "2-digit" });
  const time = formatEventDate(event.starts_at, {
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  });
  const status = canBook(event);
  const low = event.seats_available > 0 && event.seats_available <= 20;

  return (
    <article
      className="animate-rise group relative flex flex-col overflow-hidden rounded-3xl border border-border bg-card transition-all duration-500 hover:-translate-y-1 hover:border-primary/40 hover:shadow-glow"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <Link
        to="/events/$eventId"
        params={{ eventId: event.id }}
        className="relative block aspect-[16/10] overflow-hidden"
      >
        <img
          src={eventImage(event)}
          alt={event.name}
          loading={index < 3 ? "eager" : "lazy"}
          className="size-full object-cover transition-transform duration-700 group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-linear-to-t from-card via-card/10 to-transparent" />
        <div className="absolute left-4 top-4 flex flex-col items-center rounded-2xl border border-border bg-background/70 px-3 py-1.5 backdrop-blur-md">
          <span className="text-[10px] font-semibold uppercase tracking-widest text-accent">
            {month}
          </span>
          <span className="font-display text-xl font-bold leading-none">{day}</span>
        </div>
        <span className="absolute right-4 top-4 rounded-full bg-background/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider backdrop-blur-md">
          {event.category}
        </span>
        {low && (
          <span className="absolute bottom-3 left-4 inline-flex items-center gap-1 rounded-full bg-destructive px-2.5 py-1 text-[11px] font-bold text-destructive-foreground">
            <Flame className="size-3" /> Only {event.seats_available} left
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="min-w-0">
          <h3 className="font-display text-lg font-semibold leading-tight">
            <Link
              to="/events/$eventId"
              params={{ eventId: event.id }}
              className="hover:text-primary"
            >
              {event.name}
            </Link>
          </h3>
          <p className="mt-1.5 flex items-center gap-1.5 truncate text-sm text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" /> {event.venue}, {event.city} · {time}
          </p>
        </div>
        <SeatMeter seats={event.seats_available} compact />
        <div className="mt-auto flex items-end justify-between gap-3 border-t border-dashed border-border pt-4">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">From</p>
            <p className="font-display text-xl font-bold">
              {formatINR(Number(event.ticket_price))}
            </p>
          </div>
          <BookDialog event={event} disabledReason={status.ok ? null : status.reason} />
        </div>
      </div>
    </article>
  );
}
