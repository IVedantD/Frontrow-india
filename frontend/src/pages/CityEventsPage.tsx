import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpDown, ChevronRight, MapPin, Search, SlidersHorizontal, X } from "lucide-react";
import { EventCard } from "@/components/encore/EventCard";
import { EventCardSkeleton } from "@/components/encore/EventCardSkeleton";
import { SORTS, sortEvents } from "@/lib/discovery";
import { CATEGORIES, eventsQuery } from "@/lib/events";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function CityEventsPage() {
  const { city = "" } = useParams();
  const decodedCity = decodeURIComponent(city);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState("soonest");

  const { data: cityEvents = [], isLoading } = useQuery(eventsQuery({ city: decodedCity }));

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = cityEvents.filter(
      (e) =>
        (!category || e.category === category) &&
        (!term ||
          [e.name, e.venue, e.event_code, e.category].some((v) => v.toLowerCase().includes(term))),
    );
    return sortEvents(list, sort);
  }, [cityEvents, category, q, sort]);

  return (
    <main className="mx-auto min-h-[75vh] max-w-7xl px-4 py-10 sm:px-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link to="/" className="hover:text-foreground">
          Home
        </Link>
        <ChevronRight className="size-3.5" />
        <span className="text-foreground">Events in {decodedCity}</span>
      </nav>

      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.25em] text-primary">
            <MapPin className="size-3.5" /> City Spotlight
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold sm:text-5xl">
            Events in {decodedCity}
          </h1>
        </div>
        <Button asChild variant="outline" className="w-fit rounded-full">
          <Link to="/">Browse all cities</Link>
        </Button>
      </div>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={`Search events or venues in ${decodedCity}…`}
            aria-label={`Search events in ${decodedCity}`}
            className="h-10 rounded-full pl-10"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <label className="relative inline-flex items-center">
            <SlidersHorizontal className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
            <select
              aria-label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-10 cursor-pointer appearance-none rounded-full border border-border bg-card pl-9 pr-4 text-sm font-medium capitalize outline-hidden"
            >
              <option value="" className="bg-card">
                All categories
              </option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c} className="bg-card">
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="relative inline-flex items-center">
            <ArrowUpDown className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
            <select
              aria-label="Sort events"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="h-10 cursor-pointer appearance-none rounded-full border border-border bg-card pl-9 pr-4 text-sm font-medium outline-hidden"
            >
              {SORTS.map((o) => (
                <option key={o.key} value={o.key} className="bg-card">
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          {(q || category) && (
            <Button
              variant="ghost"
              className="h-10 rounded-full"
              onClick={() => {
                setQ("");
                setCategory("");
              }}
            >
              <X className="size-4" /> Clear
            </Button>
          )}
        </div>
      </div>

      <p className="mt-6 text-sm text-muted-foreground">
        {filtered.length} upcoming event{filtered.length === 1 ? "" : "s"} in {decodedCity}
      </p>

      {isLoading ? (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <EventCardSkeleton key={i} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-dashed border-border p-16 text-center">
          <p className="font-display text-2xl">No upcoming events in {decodedCity} right now.</p>
          <p className="mt-2 text-muted-foreground">
            Check back soon or explore live shows in other cities.
          </p>
          <Button asChild variant="outline" className="mt-5 rounded-full">
            <Link to="/">Explore all events</Link>
          </Button>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((e, i) => (
            <EventCard key={e.id} event={e} index={i} />
          ))}
        </div>
      )}
    </main>
  );
}

