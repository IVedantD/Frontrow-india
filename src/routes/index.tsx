import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { Search, SlidersHorizontal, X, Music, Mic2, Trophy, Drama, Laugh, PartyPopper, Sparkles } from "lucide-react";
import { LiveStage } from "@/components/encore/LiveStage";
import { EventCard } from "@/components/encore/EventCard";
import { CATEGORIES, eventsQuery, type EventCategory } from "@/lib/events";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const searchSchema = z.object({
  q: z.string().optional(),
  category: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  minPrice: z.number().optional(),
  maxPrice: z.number().optional(),
});

export const Route = createFileRoute("/")({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(eventsQuery(deps)),
  head: () => ({
    meta: [
      { title: "Encore — Live events, booked in seconds" },
      { name: "description", content: "Concerts, cricket, theatre, comedy and festivals across India. Find your night and book instantly." },
      { property: "og:title", content: "Encore — Live events, booked in seconds" },
      { property: "og:description", content: "Concerts, cricket, theatre, comedy and festivals across India." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
  errorComponent: ({ error }) => <div className="p-10 text-center text-destructive">{error instanceof Error ? error.message : "Could not load events"}</div>,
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
  const { data: events } = useSuspenseQuery(eventsQuery(search));
  const [q, setQ] = useState(search.q ?? "");
  const [showFilters, setShowFilters] = useState(!!(search.from || search.to || search.minPrice || search.maxPrice));

  const set = (patch: Partial<z.infer<typeof searchSchema>>) =>
    navigate({ to: ".", search: (prev) => ({ ...prev, ...patch }), replace: true, resetScroll: false });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    set({ q: q.trim() || undefined });
    document.getElementById("events")?.scrollIntoView({ behavior: "smooth" });
  }

  const hasFilters = !!(search.q || search.category || search.from || search.to || search.minPrice || search.maxPrice);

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
          <h1 className="animate-rise mt-6 font-display text-5xl font-extrabold leading-[0.95] tracking-tight sm:text-7xl" style={{ animationDelay: "80ms" }}>
            Feel it <span className="text-stage">live.</span>
            <br /> Book it <span className="italic text-accent">now.</span>
          </h1>
          <p className="animate-rise mt-5 max-w-xl text-base text-muted-foreground sm:text-lg" style={{ animationDelay: "160ms" }}>
            Concerts, cricket, theatre, comedy and festivals — find your night and grab seats before they're gone.
          </p>
          <form onSubmit={onSubmit} className="animate-rise mt-8 flex w-full max-w-2xl items-center gap-2 rounded-full border border-border bg-background/80 p-2 shadow-glow backdrop-blur-xl" style={{ animationDelay: "240ms" }}>
            <Search className="ml-3 size-5 shrink-0 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search events, venues, cities or codes…"
              aria-label="Search events"
              className="h-11 min-w-0 border-0 bg-transparent text-base shadow-none focus-visible:ring-0"
            />
            <Button type="submit" className="h-11 shrink-0 rounded-full bg-stage px-6 font-semibold text-primary-foreground">
              Search
            </Button>
          </form>
        </div>
      </section>

      {/* MARQUEE */}
      <div className="overflow-hidden border-b border-border bg-card py-3">
        <div className="animate-marquee flex w-max gap-10 whitespace-nowrap font-display text-sm uppercase tracking-widest text-muted-foreground">
          {Array.from({ length: 2 }).flatMap((_, k) =>
            ["Concerts", "Cricket", "Stand-up", "Theatre", "Festivals", "Conferences", "Kabaddi", "Jazz", "EDM", "Shakespeare"].map((w) => (
              <span key={`${k}-${w}`} className="flex items-center gap-10">
                {w} <Sparkles className="size-3.5 text-primary" />
              </span>
            )),
          )}
        </div>
      </div>

      {/* EVENTS */}
      <section id="events" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-14 sm:px-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">Upcoming</p>
            <h2 className="mt-2 font-display text-3xl font-bold sm:text-4xl">What's happening</h2>
          </div>
          <div className="flex gap-2">
            {hasFilters && (
              <Button variant="ghost" className="rounded-full" onClick={() => { setQ(""); navigate({ to: ".", search: {}, replace: true, resetScroll: false }); }}>
                <X className="size-4" /> Clear
              </Button>
            )}
            <Button variant="outline" className="rounded-full" onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters}>
              <SlidersHorizontal className="size-4" /> Filters
            </Button>
          </div>
        </div>

        <div className="mt-6 flex gap-2 overflow-x-auto pb-2">
          <Chip active={!search.category} onClick={() => set({ category: undefined })} label="All" />
          {CATEGORIES.map((c) => {
            const Icon = ICONS[c];
            return <Chip key={c} active={search.category === c} onClick={() => set({ category: search.category === c ? undefined : c })} label={c} icon={<Icon className="size-4" />} />;
          })}
        </div>

        {showFilters && (
          <div className="animate-rise mt-4 grid gap-4 rounded-3xl border border-border bg-card p-5 sm:grid-cols-4">
            <Field label="From date">
              <Input type="date" value={search.from ?? ""} onChange={(e) => set({ from: e.target.value || undefined })} />
            </Field>
            <Field label="To date">
              <Input type="date" value={search.to ?? ""} onChange={(e) => set({ to: e.target.value || undefined })} />
            </Field>
            <Field label="Min price (₹)">
              <Input type="number" min={0} value={search.minPrice ?? ""} onChange={(e) => set({ minPrice: e.target.value ? Number(e.target.value) : undefined })} />
            </Field>
            <Field label="Max price (₹)">
              <Input type="number" min={0} value={search.maxPrice ?? ""} onChange={(e) => set({ maxPrice: e.target.value ? Number(e.target.value) : undefined })} />
            </Field>
          </div>
        )}

        <p className="mt-6 text-sm text-muted-foreground">
          {events.length} event{events.length === 1 ? "" : "s"}
          {search.q ? <> matching “<span className="text-foreground">{search.q}</span>”</> : null}
        </p>

        {events.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-dashed border-border p-16 text-center">
            <p className="font-display text-2xl">The stage is quiet.</p>
            <p className="mt-2 text-muted-foreground">No events match those filters. Try widening your search.</p>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((e, i) => <EventCard key={e.id} event={e} index={i} />)}
          </div>
        )}
      </section>

      <footer className="border-t border-border py-10 text-center text-sm text-muted-foreground">
        <p className="font-display">encore<span className="text-primary">.</span></p>
        <p className="mt-1">Made for the Incubyte TDD kata · <Link to="/bookings" className="hover:text-foreground">My Bookings</Link></p>
      </footer>
    </main>
  );
}

function Chip({ active, onClick, label, icon }: { active: boolean; onClick: () => void; label: string; icon?: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium capitalize transition-all ${
        active ? "border-transparent bg-stage text-primary-foreground shadow-glow" : "border-border bg-card text-muted-foreground hover:text-foreground"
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
