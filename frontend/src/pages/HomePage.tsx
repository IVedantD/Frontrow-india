import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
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
} from "lucide-react";
import { CalendarView } from "@/components/encore/CalendarView";
import { CityStrip } from "@/components/encore/CityStrip";
import { EventCard } from "@/components/encore/EventCard";
import { EventCardSkeleton } from "@/components/encore/EventCardSkeleton";
import { FeaturedEvents } from "@/components/encore/FeaturedEvents";
import { DATE_PRESETS, presetRange } from "@/lib/date-presets";
import { PRICE_PRESETS, SORTS, priceRange, sortEvents } from "@/lib/discovery";
import { CATEGORIES, eventsQuery, type EventCategory, type EventFilters } from "@/lib/events";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const ICONS: Record<EventCategory, typeof Music> = {
  concert: Music,
  conference: Mic2,
  sports: Trophy,
  theatre: Drama,
  comedy: Laugh,
  festival: PartyPopper,
};

export function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters: EventFilters = {
    q: searchParams.get("q") || undefined,
    category: searchParams.get("category") || undefined,
    city: searchParams.get("city") || undefined,
    from: searchParams.get("from") || undefined,
    to: searchParams.get("to") || undefined,
    minPrice: searchParams.get("minPrice") !== null ? Number(searchParams.get("minPrice")) : undefined,
    maxPrice: searchParams.get("maxPrice") !== null ? Number(searchParams.get("maxPrice")) : undefined,
  };
  const view = searchParams.get("view") || undefined;
  const sort = searchParams.get("sort") || undefined;
  const calendar = view === "calendar";

  const { data: rawEvents = [], isLoading, isError, error } = useQuery(eventsQuery(filters));
  const { data: all = [] } = useQuery(eventsQuery({}));

  const events = sortEvents(rawEvents, sort);
  const cityCounts = all.reduce<Record<string, number>>(
    (m, e) => ((m[e.city] = (m[e.city] ?? 0) + 1), m),
    {},
  );
  const popular = all
    .filter((e) => e.seats_available > 0)
    .sort((a, b) => a.seats_available - b.seats_available)
    .slice(0, 3);

  const [q, setQ] = useState(filters.q ?? "");
  const [showFilters, setShowFilters] = useState(
    !!(filters.from || filters.to || filters.minPrice !== undefined || filters.maxPrice !== undefined),
  );

  useEffect(() => {
    setQ(filters.q ?? "");
  }, [filters.q]);

  function set(patch: Record<string, string | number | undefined>) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [k, v] of Object.entries(patch)) {
          if (v === undefined || v === "") next.delete(k);
          else next.set(k, String(v));
        }
        return next;
      },
      { replace: true },
    );
  }

  function resetAll() {
    setQ("");
    setSearchParams({}, { replace: true });
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    set({ q: q.trim() || undefined });
    document.getElementById("events")?.scrollIntoView({ behavior: "smooth" });
  }

  const hasFilters = !!(
    filters.q ||
    filters.category ||
    filters.city ||
    filters.from ||
    filters.to ||
    filters.minPrice !== undefined ||
    filters.maxPrice !== undefined ||
    sort
  );

  const featured = all.filter((e) => e.is_featured);
  const spotlight = featured.length > 0 ? featured : all.slice(0, 5);

  return (
    <main>
      <FeaturedEvents events={spotlight} />
      {all.length === 0 && !isLoading && (
        <section className="mx-auto max-w-7xl px-5 py-12 sm:px-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">frontrow.</p>
          <h1 className="mt-3 font-display text-3xl font-bold">Feel it live. Book it now.</h1>
        </section>
      )}
      <section aria-label="Event search" className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-10 lg:px-12">
          <div className="shrink-0">
            <p className="font-display text-sm font-semibold">Your next great night</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {filters.city ? `Live in ${filters.city}` : "Live across India"}
            </p>
          </div>
          <form
            onSubmit={onSubmit}
            className="flex w-full max-w-2xl items-center gap-1.5 rounded-lg border border-border bg-background p-1.5 sm:gap-2"
          >
            <Search className="ml-2 size-4 shrink-0 text-muted-foreground sm:size-5" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search events, cities or codes…"
              aria-label="Search events"
              className="h-10 min-w-0 border-0 bg-transparent text-sm shadow-none focus-visible:ring-0"
            />
            <Button
              type="submit"
              className="h-10 shrink-0 bg-stage px-3 text-sm font-semibold text-primary-foreground sm:px-4"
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
                value={sort ?? "soonest"}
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
            active={!filters.category}
            onClick={() => set({ category: undefined })}
            label="All"
          />
          {CATEGORIES.map((c) => {
            const Icon = ICONS[c];
            return (
              <Chip
                key={c}
                active={filters.category === c}
                onClick={() => set({ category: filters.category === c ? undefined : c })}
                label={c}
                icon={<Icon className="size-4" />}
              />
            );
          })}
        </div>

        <div className="mt-3 flex gap-2 overflow-x-auto pb-2">
          <Chip
            active={!filters.from && !filters.to}
            onClick={() => set({ from: undefined, to: undefined })}
            label="Any date"
          />
          {DATE_PRESETS.map((p) => {
            const range = presetRange(p.key);
            const on = filters.from === range.from && filters.to === range.to;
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
            active={filters.minPrice === undefined && filters.maxPrice === undefined}
            onClick={() => set({ minPrice: undefined, maxPrice: undefined })}
            label="Any price"
          />
          {PRICE_PRESETS.map((p) => {
            const range = priceRange(p.key);
            const on = filters.minPrice === range.minPrice && filters.maxPrice === range.maxPrice;
            return (
              <Chip
                key={p.key}
                active={on}
                onClick={() => set(on ? { minPrice: undefined, maxPrice: undefined } : range)}
                label={p.label}
              />
            );
          })}
          {filters.city && (
            <Chip
              active
              onClick={() => set({ city: undefined })}
              label={`${filters.city} ✕`}
              icon={<MapPin className="size-4" />}
            />
          )}
        </div>

        {showFilters && (
          <div className="animate-rise mt-4 grid gap-4 rounded-3xl border border-border bg-card p-5 sm:grid-cols-4">
            <Field label="From date">
              <Input
                type="date"
                value={filters.from ?? ""}
                onChange={(e) => set({ from: e.target.value || undefined })}
              />
            </Field>
            <Field label="To date">
              <Input
                type="date"
                value={filters.to ?? ""}
                onChange={(e) => set({ to: e.target.value || undefined })}
              />
            </Field>
            <Field label="Min price (₹)">
              <Input
                type="number"
                min={0}
                value={filters.minPrice ?? ""}
                onChange={(e) =>
                  set({ minPrice: e.target.value !== "" ? Number(e.target.value) : undefined })
                }
              />
            </Field>
            <Field label="Max price (₹)">
              <Input
                type="number"
                min={0}
                value={filters.maxPrice ?? ""}
                onChange={(e) =>
                  set({ maxPrice: e.target.value !== "" ? Number(e.target.value) : undefined })
                }
              />
            </Field>
          </div>
        )}

        <p className="mt-6 text-sm text-muted-foreground">
          {events.length} event{events.length === 1 ? "" : "s"}
          {filters.q ? (
            <>
              {" "}
              matching “<span className="text-foreground">{filters.q}</span>”
            </>
          ) : null}
        </p>

        {isError ? (
          <div className="mt-8 rounded-3xl border border-destructive/40 bg-destructive/10 p-10 text-center text-destructive">
            {error instanceof Error ? error.message : "Could not load events"}
          </div>
        ) : isLoading ? (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <EventCardSkeleton key={i} />
            ))}
          </div>
        ) : calendar ? (
          <CalendarView events={events} />
        ) : events.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-dashed border-border p-16 text-center">
            <p className="font-display text-2xl">The stage is quiet.</p>
            <p className="mt-2 text-muted-foreground">
              No events match those filters. Try widening your search.
            </p>
            {hasFilters && (
              <Button variant="outline" className="mt-5 rounded-full" onClick={resetAll}>
                Reset all filters
              </Button>
            )}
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
            From a packed stadium roar to a quiet jazz room, FrontRow gets you in the door — fast,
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

