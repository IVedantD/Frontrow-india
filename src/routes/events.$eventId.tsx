import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { formatDistanceToNowStrict } from "date-fns";
import { toast } from "sonner";
import {
  ArrowLeft,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  Download,
  Hash,
  MapPin,
  MapPinned,
  Share2,
  ShieldCheck,
  Ticket,
  Users,
} from "lucide-react";
import type { ReactNode } from "react";
import { canBook } from "@/lib/booking-rules";
import { eventImage, eventQuery, eventsQuery, formatEventDate, formatINR } from "@/lib/events";
import { buildIcs, relatedEvents } from "@/lib/discovery";
import { Button } from "@/components/ui/button";
import { EventCard } from "@/components/encore/EventCard";
import { SeatMeter } from "@/components/encore/SeatMeter";
import { BookDialog } from "@/components/encore/BookDialog";
import { OfferDialog } from "@/components/encore/OfferDialog";

export const Route = createFileRoute("/events/$eventId")({
  loader: async ({ context, params }) => {
    const ev = await context.queryClient.ensureQueryData(eventQuery(params.eventId));
    if (!ev) throw notFound();
    return { name: ev.name, venue: ev.venue, city: ev.city, image: eventImage(ev) };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.name} — Encore` },
          {
            name: "description",
            content: `Book tickets for ${loaderData.name} at ${loaderData.venue}, ${loaderData.city}.`,
          },
          { property: "og:title", content: `${loaderData.name} — Encore` },
          {
            property: "og:description",
            content: `Book tickets at ${loaderData.venue}, ${loaderData.city}.`,
          },
          { property: "og:type", content: "website" },
          { name: "twitter:card", content: "summary_large_image" },
          ...(loaderData.image.startsWith("https://")
            ? [
                { property: "og:image", content: loaderData.image },
                { name: "twitter:image", content: loaderData.image },
              ]
            : []),
        ]
      : [{ title: "Event — Encore" }, { name: "robots", content: "noindex" }],
  }),
  component: EventPage,
  notFoundComponent: () => (
    <div className="mx-auto max-w-md py-24 text-center">
      <p className="font-display text-2xl">This show doesn't exist.</p>
      <Link to="/" className="mt-4 inline-block text-primary">
        Back to events
      </Link>
    </div>
  ),
  errorComponent: ({ error }) => (
    <div className="p-10 text-center text-destructive">
      {error instanceof Error ? error.message : "Error"}
    </div>
  ),
});

function EventPage() {
  const { eventId } = Route.useParams();
  const { data: ev } = useSuspenseQuery(eventQuery(eventId));
  const { data: upcoming = [] } = useQuery(eventsQuery({}));
  if (!ev) return null;
  const related = relatedEvents(ev, upcoming);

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

  const d = new Date(ev.starts_at);
  const status = canBook(ev);
  const fullDate = formatEventDate(ev.starts_at, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${ev.venue}, ${ev.city}`)}`;

  return (
    <main>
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
                <Button asChild variant="outline" className="mt-5 rounded-full">
                  <a href={mapUrl} target="_blank" rel="noreferrer">
                    <MapPinned className="size-4" /> Find {ev.venue} on Google Maps
                  </a>
                </Button>
              </section>

              <section className="mt-10 border-t border-border pt-10">
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
                  The Encore experience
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
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">
                    Per ticket
                  </p>
                  <p className="font-display text-3xl font-bold">
                    {formatINR(Number(ev.ticket_price))}
                  </p>
                </div>
                <BookDialog
                  event={ev}
                  disabledReason={status.ok ? null : status.reason}
                  size="lg"
                />
              </div>
              <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
                <Ticket className="size-3.5" /> Free cancellation until the show starts.
              </p>
              <div className="mt-5 grid grid-cols-2 gap-2">
                <Button variant="outline" className="rounded-full" onClick={share}>
                  <Share2 className="size-4" /> Share
                </Button>
                <Button asChild variant="outline" className="rounded-full">
                  <a href={mapUrl} target="_blank" rel="noreferrer">
                    <MapPinned className="size-4" /> Find on map
                  </a>
                </Button>
                <Button
                  variant="outline"
                  className="col-span-2 rounded-full"
                  onClick={addToCalendar}
                >
                  <CalendarPlus className="size-4" /> Add to calendar
                </Button>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
            You might also like
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold">More like this</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((event, index) => (
              <EventCard key={event.id} event={event} index={index} />
            ))}
          </div>
        </section>
      )}
      <OfferDialog eventId={ev.id} eventName={ev.name} available={status.ok} />
    </main>
  );
}

function Row({
  icon,
  label,
  value,
  sub,
}: {
  icon: ReactNode;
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

function Detail({ label, value, icon }: { label: string; value: string; icon: ReactNode }) {
  return (
    <div className="flex gap-3 rounded-2xl border border-border bg-card p-4">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-accent [&_svg]:size-4">
        {icon}
      </span>
      <div className="min-w-0">
        <dt className="text-xs uppercase tracking-wider text-muted-foreground">{label}</dt>
        <dd className="mt-1 break-words font-semibold capitalize">{value}</dd>
      </div>
    </div>
  );
}

function Perk({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <article className="rounded-2xl border border-border bg-card p-5">
      <span className="grid size-10 place-items-center rounded-xl bg-secondary text-accent [&_svg]:size-5">
        {icon}
      </span>
      <h3 className="mt-4 font-display text-base font-semibold">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">{text}</p>
    </article>
  );
}
