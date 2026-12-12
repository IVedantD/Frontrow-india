import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { z } from "zod";
import {
  Search,
  SlidersHorizontal,
  X,
  Music,
  Mic2,
  Trophy,
  Drama,
  Laugh,
  PartyPopper,
  Sparkles,
  MapPin,
  LayoutGrid,
  CalendarDays,
  Flame,
  ArrowRight,
  ArrowUpDown,
  RotateCcw,
} from "lucide-react";
import { CalendarView } from "@/components/encore/CalendarView";
import { CityStrip } from "@/components/encore/CityStrip";
import { DATE_PRESETS, presetRange } from "@/lib/date-presets";
import { LiveStage } from "@/components/encore/LiveStage";
import { EventCard } from "@/components/encore/EventCard";
import { CATEGORIES, CITIES, eventsQuery, type EventCategory } from "@/lib/events";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EventGridSkeleton } from "@/components/encore/EventCardSkeleton";
import { PRICE_PRESETS, SORTS, priceRange, sortEvents } from "@/lib/discovery";

const searchSchema = z.object({
  q: z.string().optional(),
  category: z.string().optional(),
  city: z.string().optional(),
  view: z.string().optional(),
  sort: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  minPrice: z.number().optional(),
  maxPrice: z.number().optional(),
});

export const Route = createFileRoute("/")({
  validateSearch: searchSchema,
  loaderDeps: ({ search: { view: _v, sort: _s, ...f } }) => f,
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(eventsQuery(deps)),
  head: () => ({
    meta: [
      { title: "Encore — Live events, booked in seconds" },
      {
        name: "description",
        content:
          "Concerts, cricket, theatre, comedy and festivals across India. Find your night and book instantly.",
      },
      { property: "og:title", content: "Encore — Live events, booked in seconds" },
      {
        property: "og:description",
        content: "Concerts, cricket, theatre, comedy and festivals across India.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
  pendingComponent: () => (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
      <EventGridSkeleton />
    </div>
  ),
  errorComponent: ({ error }) => (
    <div className="p-10 text-center text-destructive">
      {error instanceof Error ? error.message : "Could not load events"}
    </div>
  ),
  notFoundComponent: () => <div className="p-10 text-center">Not found</div>,
});

const ICONS: Record<EventCategory, typeof Music> = {
  concert: Music,
  conference: Mic2,
  sports: Trophy,
  theatre: Drama,
  comedy: Laugh,
  festival: PartyPopper,
};

function Home() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/" });
  const { data: raw } = useSuspenseQuery(eventsQuery(Route.useLoaderDeps()));
  const events = sortEvents(raw, search.sort);
  const { data: all = [] } = useQuery(eventsQuery({}));
  const cityCounts = all.reduce<Record<string, number>>(
    (m, e) => ((m[e.city] = (m[e.city] ?? 0) + 1), m),
    {},
  );
  const popular = all
    .filter((e) => e.seats_available > 0)
    .sort((a, b) => a.seats_available - b.seats_available)
    .slice(0, 3);
  const calendar = search.view === "calendar";
  const [q, setQ] = useState(search.q ?? "");
  const [showFilters, setShowFilters] = useState(
    !!(search.from || search.to || search.minPrice || search.maxPrice),
  );

  const set = (patch: Partial<z.infer<typeof searchSchema>>) =>
    navigate({
      to: ".",
      search: (prev) => ({ ...prev, ...patch }),
      replace: true,
      resetScroll: false,
    });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    set({ q: q.trim() || undefined });
    document.getElementById("events")?.scrollIntoView({ behavior: "smooth" });
  }

  // When a filter changes (city, category, dates, price, search), bring the results into view
  const filterKey = JSON.stringify([
    search.q,
    search.category,
    search.city,
    search.from,
    search.to,
    search.minPrice,
    search.maxPrice,
  ]);
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const el = document.getElementById("events");
    if (!el) return;
    const top = el.getBoundingClientRect().top;
    if (top > window.innerHeight * 0.5 || top < 0)
      el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [filterKey]);

  const resetAll = () => {
    setQ("");
    navigate({ to: ".", search: {}, replace: true, resetScroll: false });
  };
  const hasFilters = !!(
    search.q ||
    search.category ||
    search.city ||
    search.from ||
    search.to ||
    search.minPrice ||
    search.maxPrice
  );

  return (
    <main>
      {/* HERO */}
      <section className="relative isolate min-h-[640px] overflow-hidden border-b border-border">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,var(--color-primary)_0%,transparent_60%)] opacity-30" />
        <LiveStage />
        <div className="relative mx-auto flex max-w-5xl flex-col items-center px-4 pb-56 pt-20 text-center sm:pt-28">
          <span className="animate-rise inline-flex items-center gap-2 rounded-full border border-border bg-background/60 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] backdrop-blur">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-destructive opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-destructive" />
            </span>
            Live across India
          </span>
          <h1
            className="animate-rise mt-6 font-display text-5xl font-extrabold leading-[0.95] tracking-tight sm:text-7xl"
            style={{ animationDelay: "80ms" }}
          >
            Feel it <span className="text-stage">live.</span>
            <br /> Book it <span className="italic text-accent">now.</span>
          </h1>
          <p
            className="animate-rise mt-5 max-w-xl text-base text-muted-foreground sm:text-lg"
            style={{ animationDelay: "160ms" }}
          >
            Concerts, cricket, theatre, comedy and festivals — find your night and grab seats before
            they're gone.
          </p>
          <form
            onSubmit={onSubmit}
            className="animate-rise mt-8 flex w-full max-w-2xl items-center gap-2 rounded-full border border-border bg-background/80 p-2 shadow-glow backdrop-blur-xl"
            style={{ animationDelay: "240ms" }}
          >
            <Search className="ml-3 size-5 shrink-0 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search events, venues, cities or codes…"
              aria-label="Search events"
              className="h-11 min-w-0 border-0 bg-transparent text-base shadow-none focus-visible:ring-0"
            />
            <div className="relative hidden shrink-0 items-center border-l border-border pl-2 sm:flex">
              <MapPin className="pointer-events-none absolute left-4 size-4 text-primary" />
              <select
                aria-label="City"
                value={search.city ?? ""}
                onChange={(e) => set({ city: e.target.value || undefined })}
                className="h-11 cursor-pointer appearance-none rounded-full bg-transparent pl-8 pr-3 text-sm font-medium outline-hidden"
              >
                <option value="" className="bg-card">
                  All cities
                </option>
                {CITIES.map((c) => (
                  <option key={c} value={c} className="bg-card">
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <Button
              type="submit"
              className="h-11 shrink-0 rounded-full bg-stage px-6 font-semibold text-primary-foreground"
            >
              Search
            </Button>
          </form>
        </div>
      </section>

      {/* MARQUEE */}
      <div className="overflow-hidden border-b border-border bg-card py-3">
        <div className="animate-marquee flex w-max gap-10 whitespace-nowrap font-display text-sm uppercase tracking-widest text-muted-foreground">
          {Array.from({ length: 2 }).flatMap((_, k) =>
            [
              "Concerts",
              "Cricket",
              "Stand-up",
              "Theatre",
              "Festivals",
              "Conferences",
              "Kabaddi",
              "Jazz",
              "EDM",
              "Shakespeare",
            ].map((w) => (
              <span key={`${k}-${w}`} className="flex items-center gap-10">
                {w} <Sparkles className="size-3.5 text-primary" />
              </span>
            )),
          )}
        </div>
      </div>

      {/* POPULAR */}
      {!hasFilters && popular.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.25em] text-destructive">
            <Flame className="size-3.5" /> Selling fast
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold sm:text-4xl">Popular right now</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {popular.map((e, i) => (
              <EventCard key={e.id} event={e} index={i} />
            ))}
          </div>
        </section>
      )}

      {/* EVENTS */}
      <section id="events" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-14 sm:px-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
              Upcoming
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold sm:text-4xl">What's happening</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {hasFilters && (
              <Button variant="ghost" className="rounded-full" onClick={resetAll}>
                <X className="size-4" /> Clear
              </Button>
            )}
            <div
              className="flex rounded-full border border-border bg-card p-1"
              role="group"
              aria-label="View mode"
            >
              <button
                type="button"
                aria-pressed={!calendar}
                onClick={() => set({ view: undefined })}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm ${!calendar ? "bg-secondary text-foreground" : "text-muted-foreground"}`}
              >
                <LayoutGrid className="size-4" /> Grid
              </button>
              <button
                type="button"
                aria-pressed={calendar}
                onClick={() => set({ view: "calendar" })}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm ${calendar ? "bg-secondary text-foreground" : "text-muted-foreground"}`}
              >
                <CalendarDays className="size-4" /> Calendar
              </button>
            </div>
            <label className="relative inline-flex items-center">
              <ArrowUpDown className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
              <select
                aria-label="Sort events"
                value={search.sort ?? "soonest"}
                onChange={(e) =>
                  set({ sort: e.target.value === "soonest" ? undefined : e.target.value })
                }
                className="h-10 cursor-pointer appearance-none rounded-full border border-border bg-card pl-9 pr-4 text-sm font-medium outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
              >
                {SORTS.map((o) => (
                  <option key={o.key} value={o.key} className="bg-card">
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
            <Button
              variant="outline"
              className="rounded-full"
              onClick={() => setShowFilters((s) => !s)}
              aria-expanded={showFilters}
            >
              <SlidersHorizontal className="size-4" /> Filters
            </Button>
          </div>
        </div>

        <div className="mt-6 flex gap-2 overflow-x-auto pb-2">
          <Chip
            active={!search.category}
            onClick={() => set({ category: undefined })}
            label="All"
          />
          {CATEGORIES.map((c) => {
            const Icon = ICONS[c];
            return (
              <Chip
                key={c}
                active={search.category === c}
                onClick={() => set({ category: search.category === c ? undefined : c })}
                label={c}
                icon={<Icon className="size-4" />}
              />
            );
          })}
        </div>

        <div className="mt-3 flex gap-2 overflow-x-auto pb-2">
          <Chip
            active={!search.from && !search.to}
            onClick={() => set({ from: undefined, to: undefined })}
            label="Any date"
          />
          {DATE_PRESETS.map((p) => {
            const range = presetRange(p.key);
            const on = search.from === range.from && search.to === range.to;
            return (
              <Chip
                key={p.key}
                active={on}
                onClick={() => set(on ? { from: undefined, to: undefined } : range)}
                label={p.label}
              />
            );
          })}
          <span className="mx-1 w-px shrink-0 self-stretch bg-border" aria-hidden />
          <Chip
            active={search.minPrice === undefined && search.maxPrice === undefined}
            onClick={() => set({ minPrice: undefined, maxPrice: undefined })}
            label="Any price"
          />
          {PRICE_PRESETS.map((p) => {
            const range = priceRange(p.key);
            const on = search.minPrice === range.minPrice && search.maxPrice === range.maxPrice;
            return (
              <Chip
                key={p.key}
                active={on}
                onClick={() => set(on ? { minPrice: undefined, maxPrice: undefined } : range)}
                label={p.label}
              />
            );
          })}
          {search.city && (
            <Chip
              active
              onClick={() => set({ city: undefined })}
              label={`${search.city} ✕`}
              icon={<MapPin className="size-4" />}
            />
          )}
        </div>

        {showFilters && (
          <div className="animate-rise mt-4 grid gap-4 rounded-3xl border border-border bg-card p-5 sm:grid-cols-4">
            <Field label="From date">
              <Input
                type="date"
                value={search.from ?? ""}
                onChange={(e) => set({ from: e.target.value || undefined })}
              />
            </Field>
            <Field label="To date">
              <Input
                type="date"
                value={search.to ?? ""}
                onChange={(e) => set({ to: e.target.value || undefined })}
              />
            </Field>
            <Field label="Min price (₹)">
              <Input
                type="number"
                min={0}
                value={search.minPrice ?? ""}
                onChange={(e) =>
                  set({ minPrice: e.target.value ? Number(e.target.value) : undefined })
                }
              />
            </Field>
            <Field label="Max price (₹)">
              <Input
                type="number"
                min={0}
                value={search.maxPrice ?? ""}
                onChange={(e) =>
                  set({ maxPrice: e.target.value ? Number(e.target.value) : undefined })
                }
              />
            </Field>
          </div>
        )}

        <p className="mt-6 text-sm text-muted-foreground">
          {events.length} event{events.length === 1 ? "" : "s"}
          {search.q ? (
            <>
              {" "}
              matching “<span className="text-foreground">{search.q}</span>”
            </>
          ) : null}
        </p>

        {calendar ? (
          <CalendarView events={events} />
        ) : events.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-dashed border-border p-16 text-center">
            <p className="font-display text-2xl">The stage is quiet.</p>
            <p className="mt-2 text-muted-foreground">
              No events match those filters. Try widening your search.
            </p>
            <Button
              onClick={resetAll}
              className="mt-6 rounded-full bg-stage font-semibold text-primary-foreground shadow-glow"
            >
              <RotateCcw className="size-4" /> Reset all filters
            </Button>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((e, i) => (
              <EventCard key={e.id} event={e} index={i} />
            ))}
          </div>
        )}
      </section>

      <CityStrip counts={cityCounts} />

      {/* STORY */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="relative overflow-hidden rounded-[2rem] border border-border bg-card p-8 sm:p-14">
          <div className="absolute -right-20 -top-20 size-72 rounded-full bg-stage opacity-20 blur-3xl" />
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">Our story</p>
          <h2 className="mt-3 max-w-2xl font-display text-3xl font-bold sm:text-5xl">
            Where India comes <span className="text-stage">alive</span> through events.
          </h2>
          <p className="mt-4 max-w-xl text-muted-foreground">
            From a packed stadium roar to a quiet jazz room, Encore gets you in the door — fast,
            fair and with no seat ever sold twice.
          </p>
          <Button asChild variant="outline" className="mt-8 rounded-full">
            <Link to="/about">
              Learn more <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
      </section>
    </main>
  );
}

function Chip({
  active,
  onClick,
  label,
  icon,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  icon?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium capitalize transition-all ${
        active
          ? "border-transparent bg-stage text-primary-foreground shadow-glow"
          : "border-border bg-card text-muted-foreground hover:text-foreground"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
      {label}
      {children}
    </label>
  );
}
