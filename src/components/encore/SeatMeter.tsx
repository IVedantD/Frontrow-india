import { seatUrgency } from "@/lib/discovery";

const LABEL = {
  sold_out: "Sold out",
  almost_gone: "Almost gone",
  filling_fast: "Filling fast",
  available: "Seats available",
} as const;

/** Seat urgency bar. `compact` hides it unless seats are filling up. */
export function SeatMeter({ seats, compact = false }: { seats: number; compact?: boolean }) {
  const { level, percent } = seatUrgency(seats);
  if (compact && level === "available") return null;
  const hot = level !== "available";
  return (
    <div>
      <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider">
        <span className={hot ? "text-destructive" : "text-muted-foreground"}>{LABEL[level]}</span>
        <span className="text-muted-foreground">
          {seats > 0 ? `${seats.toLocaleString("en-IN")} left` : "0 left"}
        </span>
      </div>
      <div
        className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-label="How full this event is"
      >
        <div
          className={`h-full rounded-full transition-all duration-700 ${hot ? "bg-stage" : "bg-accent"}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
