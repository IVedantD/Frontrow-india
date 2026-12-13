import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CalendarDays, History, MapPin } from "lucide-react";
import { eventImage, formatINR, pastEventsQuery } from "@/lib/events";
import { Button } from "@/components/ui/button";
import { EventCardSkeleton } from "@/components/encore/EventCardSkeleton";

const eventDate = (value: string) =>
  new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));

export function PastEventsPage() {
  const { data: events = [], isLoading } = useQuery(pastEventsQuery());

  return (
    <main className="mx-auto min-h-[70vh] max-w-7xl px-4 py-14 sm:px-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.25em] text-primary">
            <History className="size-4" /> The FrontRow archive
          </p>
          <h1 className="mt-3 font-display text-4xl font-bold sm:text-5xl">Past events</h1>
          <p className="mt-3 max-w-xl text-muted-foreground">
            The shows have ended, but the memories are still on stage.
          </p>
        </div>
        <Button asChild variant="outline" className="w-fit rounded-full">
          <Link to="/">
            Discover upcoming events <ArrowRight />
          </Link>
        </Button>
      </div>

      <p className="mt-8 text-sm text-muted-foreground">
        {events.length} past event{events.length === 1 ? "" : "s"}
      </p>

      {isLoading ? (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <EventCardSkeleton key={i} />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-dashed border-border p-16 text-center">
          <History className="mx-auto size-8 text-muted-foreground" />
          <h2 className="mt-4 font-display text-2xl">The archive is waiting for its first show.</h2>
          <p className="mt-2 text-muted-foreground">Ended events will appear here automatically.</p>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event, index) => (
            <article
              key={event.id}
              className="animate-rise group overflow-hidden rounded-3xl border border-border bg-card"
              style={{ animationDelay: `${index * 60}ms` }}
            >
              <Link
                to={`/events/${event.id}`}
                className="relative block aspect-[16/10] overflow-hidden"
              >
                <img
                  src={eventImage(event)}
                  alt={event.name}
                  loading={index < 3 ? "eager" : "lazy"}
                  className="size-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-linear-to-t from-card via-card/10 to-transparent" />
                <span className="absolute left-4 top-4 rounded-full bg-background/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider backdrop-blur-md">
                  Event ended
                </span>
                <span className="absolute right-4 top-4 rounded-full bg-background/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider backdrop-blur-md">
                  {event.category}
                </span>
              </Link>
              <div className="p-5">
                <h2 className="font-display text-lg font-semibold leading-tight">
                  <Link to={`/events/${event.id}`} className="hover:text-primary">
                    {event.name}
                  </Link>
                </h2>
                <div className="mt-3 space-y-2 text-sm text-muted-foreground">
                  <p className="flex items-center gap-2">
                    <CalendarDays className="size-4 shrink-0 text-accent" />
                    {eventDate(event.starts_at)}
                  </p>
                  <p className="flex items-center gap-2">
                    <MapPin className="size-4 shrink-0 text-accent" />
                    {event.venue}, {event.city}
                  </p>
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-dashed border-border pt-4">
                  <span className="text-sm text-muted-foreground">
                    Tickets were {formatINR(Number(event.ticket_price))}
                  </span>
                  <Button asChild variant="ghost" size="sm" className="rounded-full">
                    <Link to={`/events/${event.id}`}>
                      Details <ArrowRight />
                    </Link>
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}

