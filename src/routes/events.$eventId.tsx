import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { format, formatDistanceToNowStrict } from "date-fns";
import {
  ArrowLeft,
  CalendarDays,
  MapPin,
  Ticket,
  Users,
  Hash,
  Share2,
  CalendarPlus,
} from "lucide-react";
import { canBook } from "@/lib/booking-rules";
import { eventImage, eventQuery, eventsQuery, formatINR } from "@/lib/events";
import { buildIcs, relatedEvents } from "@/lib/discovery";
import { Button } from "@/components/ui/button";
import { EventCard } from "@/components/encore/EventCard";
import { SeatMeter } from "@/components/encore/SeatMeter";
import { BookDialog } from "@/components/encore/BookDialog";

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

  return (
    <main>
      <section className="relative isolate overflow-hidden">
        <img
          src={eventImage(ev)}
          alt=""
          className="absolute inset-0 -z-10 size-full scale-110 object-cover opacity-40 blur-sm"
        />
        <div className="absolute inset-0 -z-10 bg-linear-to-b from-background/40 via-background/80 to-background" />
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.2fr_1fr] lg:py-20">
          <div className="animate-rise">
            <Link
              to="/"
              className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="size-4" /> All events
            </Link>
            <span className="mt-6 inline-block rounded-full bg-stage px-3 py-1 text-xs font-bold uppercase tracking-wider text-primary-foreground">
              {ev.category}
            </span>
            <h1 className="mt-4 font-display text-4xl font-extrabold leading-tight sm:text-6xl">
              {ev.name}
            </h1>
            <p className="mt-4 max-w-xl text-lg text-muted-foreground">{ev.description}</p>
            <img
              src={eventImage(ev)}
              alt={ev.name}
              className="mt-8 aspect-video w-full rounded-3xl border border-border object-cover shadow-glow"
            />
          </div>
          <aside
            className="animate-rise self-start rounded-3xl border border-border bg-card/80 p-6 backdrop-blur-xl lg:sticky lg:top-24"
            style={{ animationDelay: "120ms" }}
          >
            <ul className="space-y-4 text-sm">
              <Row
                icon={<CalendarDays className="size-4" />}
                label="When"
                value={format(d, "EEEE, d MMMM yyyy · h:mm a")}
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
            <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
              <Ticket className="size-3.5" /> Free cancellation until the show starts.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <Button variant="outline" className="rounded-full" onClick={share}>
                <Share2 className="size-4" /> Share
              </Button>
              <Button variant="outline" className="rounded-full" onClick={addToCalendar}>
                <CalendarPlus className="size-4" /> Add to calendar
              </Button>
            </div>
          </aside>
        </div>
      </section>
      {related.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
            You might also like
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold">More like this</h2>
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
