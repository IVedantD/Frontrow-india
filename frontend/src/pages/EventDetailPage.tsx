import { Link, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { formatDistanceToNowStrict } from "date-fns";
import {
  ArrowLeft,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  Download,
  Globe,
  Hash,
  MapPin,
  MapPinned,
  RefreshCw,
  Share2,
  ShieldCheck,
  Ticket,
  Users,
} from "lucide-react";
import { ApiError } from "@/api/client";
import { canBook } from "@/lib/booking-rules";
import {
  eventImage,
  eventQuery,
  eventsQuery,
  formatEventDate,
  formatINR,
  isOnlineEvent,
  type EventRow,
} from "@/lib/events";
import { buildIcs, relatedEvents } from "@/lib/discovery";
import { Button } from "@/components/ui/button";
import { EventCard } from "@/components/encore/EventCard";
import { SeatMeter } from "@/components/encore/SeatMeter";
import { BookDialog } from "@/components/encore/BookDialog";
import { OfferDialog } from "@/components/encore/OfferDialog";
import { Skeleton } from "@/components/ui/skeleton";

export function EventDetailPage() {
  const { eventId = "" } = useParams();
  const qc = useQueryClient();
  const {
    data: ev,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    ...eventQuery(eventId),
    refetchInterval: 15_000,
    placeholderData: () => {
      const cached = qc.getQueriesData<EventRow[]>({ queryKey: ["events"] });
      for (const [, list] of cached) {
        if (Array.isArray(list)) {
          const hit = list.find((item) => item.id === eventId);
          if (hit) return hit;
        }
      }
      return undefined;
    },
  });
  const { data: upcoming = [] } = useQuery(eventsQuery({}));

  if (isLoading) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <Skeleton className="h-10 w-32 rounded-full" />
        <Skeleton className="mt-6 h-12 w-2/3 rounded-xl" />
        <Skeleton className="mt-8 aspect-video w-full rounded-3xl" />
      </main>
    );
  }

  if (isError && !(error instanceof ApiError && error.status === 404)) {
    return (
      <main className="mx-auto max-w-md py-24 text-center">
        <p className="font-display text-2xl">Couldn&apos;t load this event.</p>
        <p className="mt-2 text-sm text-muted-foreground">
          {error instanceof Error ? error.message : "Please check your connection and try again."}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button onClick={() => refetch()} className="rounded-full bg-stage text-primary-foreground">
            <RefreshCw className="size-4" /> Try again
          </Button>
          <Button asChild variant="outline" className="rounded-full">
            <Link to="/">Back to events</Link>
          </Button>
        </div>
      </main>
    );
  }

  if (!ev) {
    return (
      <main className="mx-auto max-w-md py-24 text-center">
        <p className="font-display text-2xl">This show doesn&apos;t exist.</p>
        <Link to="/" className="mt-4 inline-block text-primary">
          Back to events
        </Link>
      </main>
    );
  }

  const related = relatedEvents(ev, upcoming);
  const d = new Date(ev.starts_at);
  const status = canBook(ev);
  const fullDate = formatEventDate(ev.starts_at);
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${ev.venue} ${ev.city}`,
  )}`;

  async function share() {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied — send it to your crew!");
    } catch {
      toast.error("Couldn't copy the link");
    }
  }

  function addToCalendar() {
    if (!ev) return;
    const blob = new Blob([buildIcs(ev, window.location.href)], {
      type: "text/calendar;charset=utf-8",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${ev.event_code}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  return (
    <main>
      <OfferDialog eventId={ev.id} eventName={ev.name} available={status.ok} />
      <section className="relative isolate overflow-clip">
        <img
          src={eventImage(ev)}
          alt=""
          className="absolute inset-0 -z-10 size-full scale-110 object-cover opacity-30 blur-md"
        />
        <div className="absolute inset-0 -z-10 bg-linear-to-b from-background/50 via-background/90 to-background" />
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-14">
          <Link
            to="/"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" /> All events
          </Link>

          <div className="mt-8 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_390px] xl:gap-14">
            <div className="min-w-0">
              <article className="animate-rise">
                <span className="inline-block rounded-full bg-stage px-3 py-1 text-xs font-bold uppercase tracking-wider text-primary-foreground">
                  {ev.category}
                </span>
                <h1 className="mt-4 max-w-4xl font-display text-4xl font-extrabold leading-tight sm:text-5xl xl:text-6xl">
                  {ev.name}
                </h1>
                <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-2">
                    <CalendarDays className="size-4 text-accent" /> {fullDate}
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <MapPin className="size-4 text-accent" /> {ev.city}
                  </span>
                </div>
                <img
                  src={eventImage(ev)}
                  alt={ev.name}
                  className="mt-8 aspect-video w-full rounded-3xl border border-border object-cover shadow-glow"
                />
              </article>

              <section className="mt-12 border-t border-border pt-10">
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
                  About the event
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold">What awaits you</h2>
                <p className="mt-5 max-w-3xl text-lg leading-8 text-muted-foreground">
                  {ev.description}
                </p>
              </section>

              <section className="mt-10 border-t border-border pt-10">
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
                  Event details
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold">Good to know</h2>
                <dl className="mt-6 grid gap-4 sm:grid-cols-2">
                  <Detail label="Venue" value={ev.venue} icon={<MapPin />} />
                  <Detail label="City" value={ev.city} icon={<MapPinned />} />
                  <Detail label="Category" value={ev.category} icon={<Ticket />} />
                  <Detail label="Event code" value={ev.event_code} icon={<Hash />} />
                </dl>
                {isOnlineEvent(ev) ? (
                  <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-border bg-card/70 px-4 py-2 text-sm text-muted-foreground">
                    <Globe className="size-4 text-accent" /> Online live stream · Joining link
                    unlocks before showtime
                  </p>
                ) : (
                  <Button asChild variant="outline" className="mt-5 rounded-full">
                    <a href={mapUrl} target="_blank" rel="noreferrer">
                      <MapPinned className="size-4" /> Find {ev.venue} on Google Maps
                    </a>
                  </Button>
                )}
              </section>

              <section className="mt-10 border-t border-border pt-10">
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
                  The FrontRow experience
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold">Book with confidence</h2>
                <div className="mt-6 grid gap-4 sm:grid-cols-3">
                  <Perk
                    icon={<CheckCircle2 />}
                    title="Instant confirmation"
                    text="Your booking appears in My Bookings as soon as it is confirmed."
                  />
                  <Perk
                    icon={<Download />}
                    title="Your ticket, your way"
                    text="Download a PDF e-ticket or open your QR pass whenever you need it."
                  />
                  <Perk
                    icon={<ShieldCheck />}
                    title="Flexible plans"
                    text="Cancel before the event starts and follow your refund status in My Bookings."
                  />
                </div>
              </section>
            </div>

            <aside
              id="ticket-panel"
              className="animate-rise self-start rounded-3xl border border-border bg-card/90 p-6 shadow-glow backdrop-blur-xl lg:sticky lg:top-24"
              style={{ animationDelay: "120ms" }}
              aria-label="Ticket booking"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">
                Your night starts here
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold">Tickets & details</h2>
              <ul className="mt-6 space-y-4 text-sm">
                <Row
                  icon={<CalendarDays className="size-4" />}
                  label="When"
                  value={fullDate}
                  sub={d > new Date() ? `in ${formatDistanceToNowStrict(d)}` : "Started"}
                />
                <Row
                  icon={<MapPin className="size-4" />}
                  label="Where"
                  value={ev.venue}
                  sub={ev.city}
                />
                <Row
                  icon={<Users className="size-4" />}
                  label="Seats available"
                  value={ev.seats_available.toLocaleString("en-IN")}
                />
                <Row icon={<Hash className="size-4" />} label="Event code" value={ev.event_code} />
              </ul>
              <div className="mt-5">
                <SeatMeter seats={ev.seats_available} />
              </div>
              <div className="mt-6 flex items-center justify-between gap-4 border-t border-dashed border-border pt-6">
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">Per ticket</p>
                  <p className="font-display text-3xl font-bold">
                    {formatINR(Number(ev.ticket_price))}
                  </p>
                </div>
                <BookDialog event={ev} disabledReason={status.ok ? null : status.reason} size="lg" />
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button variant="outline" size="sm" className="flex-1 rounded-full" onClick={share}>
                  <Share2 className="size-4" /> Share
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 rounded-full"
                  onClick={addToCalendar}
                >
                  <CalendarPlus className="size-4" /> Calendar (.ics)
                </Button>
              </div>
              <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
                <Ticket className="size-3.5" /> Free cancellation until the show starts.
              </p>
            </aside>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="mx-auto max-w-7xl border-t border-border px-4 py-14 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
            More like this
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold">Keep the night going</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((e, i) => (
              <EventCard key={e.id} event={e} index={i} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

function Row({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <li className="flex gap-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-secondary text-accent">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-xs uppercase tracking-wider text-muted-foreground">{label}</p>
        <p className="font-semibold">{value}</p>
        {sub && <p className="text-muted-foreground">{sub}</p>}
      </div>
    </li>
  );
}

function Detail({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-border bg-card/70 p-4">
      <span className="mt-0.5 text-accent [&>svg]:size-4">{icon}</span>
      <div>
        <dt className="text-xs uppercase tracking-wider text-muted-foreground">{label}</dt>
        <dd className="mt-0.5 font-semibold capitalize">{value}</dd>
      </div>
    </div>
  );
}

function Perk({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card/70 p-5">
      <span className="text-primary [&>svg]:size-5">{icon}</span>
      <h3 className="mt-3 font-display text-base font-semibold">{title}</h3>
      <p className="mt-1.5 text-sm text-muted-foreground">{text}</p>
    </div>
  );
}
