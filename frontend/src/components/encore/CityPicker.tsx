import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ChevronDown,
  Globe,
  Landmark,
  MapPin,
  Building2,
  Waves,
  Castle,
  Mountain,
  Ship,
  TreePalm,
  Check,
} from "lucide-react";
import { CITIES, eventsQuery } from "@/lib/events";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const ICON: Record<string, typeof MapPin> = {
  Online: Globe,
  "New Delhi": Landmark,
  Mumbai: Waves,
  Bengaluru: Building2,
  Pune: Mountain,
  Hyderabad: Castle,
  Kolkata: Ship,
  Goa: TreePalm,
};

/** Header city selector; navigates to `/city/:city` or `/` for all cities. */
export function CityPicker() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { data: upcoming = [] } = useQuery(eventsQuery({}));
  const cities = Array.from(
    new Set<string>([
      ...CITIES,
      ...upcoming.map((e) => e.city.trim()).filter(Boolean),
    ]),
  );
  const cityMatch = location.pathname.match(/^\/city\/(.+)$/);
  const current = cityMatch
    ? decodeURIComponent(cityMatch[1])
    : location.pathname === "/"
      ? new URLSearchParams(location.search).get("city")
      : null;

  function pick(city: string | undefined) {
    setOpen(false);
    if (city) {
      navigate(`/city/${encodeURIComponent(city)}`);
      return;
    }
    navigate("/");
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-xs font-medium transition-colors hover:border-primary/50 sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-sm"
        aria-label={`Choose city, currently ${current ?? "all cities"}`}
      >
        <MapPin className="size-3.5 shrink-0 text-primary" />
        <span className="max-w-20 truncate sm:max-w-28">{current ?? "All Cities"}</span>
        <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Pick your city</DialogTitle>
            <DialogDescription>See what's live near you.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {cities.map((c) => {
              const Icon = ICON[c] ?? MapPin;
              const on = current === c;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => pick(c)}
                  aria-pressed={on}
                  className={`group relative flex flex-col items-center gap-2 rounded-2xl border p-4 text-sm font-medium transition-all hover:-translate-y-0.5 ${on ? "border-transparent bg-stage text-primary-foreground shadow-glow" : "border-border bg-card hover:border-primary/50"}`}
                >
                  <Icon className={`size-7 ${on ? "" : "text-accent"}`} />
                  {c}
                  {on && <Check className="absolute right-2 top-2 size-3.5" />}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => pick(undefined)}
            className="mt-1 text-sm text-primary hover:underline"
          >
            Show all cities
          </button>
        </DialogContent>
      </Dialog>
    </>
  );
}
