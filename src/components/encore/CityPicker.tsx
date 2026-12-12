import { useState } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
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
import { CITIES } from "@/lib/events";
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

/** Header city selector; writes the `city` filter on the home page. */
export function CityPicker() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const current = useRouterState({
    select: (s) =>
      s.location.pathname === "/" ? ((s.location.search as { city?: string }).city ?? null) : null,
  });

  function pick(city: string | undefined) {
    setOpen(false);
    navigate({
      to: "/",
      search: (prev: Record<string, unknown>) => ({ ...prev, city }),
      resetScroll: false,
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-sm font-medium transition-colors hover:border-primary/50"
        aria-label={`Choose city, currently ${current ?? "all cities"}`}
      >
        <MapPin className="size-3.5 shrink-0 text-primary" />
        <span className="max-w-24 truncate">{current ?? "All Cities"}</span>
        <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Pick your city</DialogTitle>
            <DialogDescription>See what's live near you.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {CITIES.map((c) => {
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
