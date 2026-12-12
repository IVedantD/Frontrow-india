import { Link } from "react-router-dom";
import {
  Wifi,
  Landmark,
  Building2,
  Trees,
  Mountain,
  Castle,
  Ship,
  TreePalm,
  MapPin,
  type LucideIcon,
} from "lucide-react";
import { CITIES } from "@/lib/events";

const ICON: Record<string, LucideIcon> = {
  Online: Wifi,
  "New Delhi": Landmark,
  Mumbai: Building2,
  Bengaluru: Trees,
  Pune: Mountain,
  Hyderabad: Castle,
  Kolkata: Ship,
  Goa: TreePalm,
};

export function CityStrip({ counts }: { counts: Record<string, number> }) {
  const cities = Array.from(
    new Set<string>([
      ...CITIES,
      ...Object.keys(counts)
        .map((c) => c.trim())
        .filter(Boolean),
    ]),
  );
  return (
    <section className="border-y border-border bg-card/40">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">
          The thrill is near
        </p>
        <h2 className="mt-2 max-w-2xl font-display text-3xl font-bold sm:text-4xl">
          Find your city. Find your night.
        </h2>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {cities.map((c, i) => {
            const Icon = ICON[c] ?? MapPin;
            const n = counts[c] ?? 0;
            return (
              <Link
                key={c}
                to={`/city/${encodeURIComponent(c)}`}
                className="animate-rise group relative overflow-hidden rounded-3xl border border-border bg-background p-5 transition-all hover:-translate-y-1 hover:border-primary/50 hover:shadow-glow"
                style={{ animationDelay: `${i * 50}ms` }}
              >
                <div className="absolute -right-6 -top-6 size-24 rounded-full bg-stage opacity-10 blur-2xl transition-opacity group-hover:opacity-40" />
                <Icon className="size-7 text-primary" />
                <p className="mt-6 font-display text-lg font-semibold">{c}</p>
                <p className="text-xs text-muted-foreground">
                  {n ? `${n} event${n === 1 ? "" : "s"}` : "Coming soon"}
                </p>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
