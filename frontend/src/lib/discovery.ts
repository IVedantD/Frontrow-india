/** Pure helpers for discovery (sorting, price presets, urgency, related events), bookings filtering and .ics export. */
export type SortKey = "soonest" | "price_asc" | "price_desc" | "filling_fast";
export const SORTS: { key: SortKey; label: string }[] = [
  { key: "soonest", label: "Soonest first" },
  { key: "price_asc", label: "Price: low to high" },
  { key: "price_desc", label: "Price: high to low" },
  { key: "filling_fast", label: "Filling fast" },
];

type Sortable = { starts_at: string; ticket_price: number | string; seats_available: number };

export function sortEvents<T extends Sortable>(events: T[], sort: string | undefined): T[] {
  const list = [...events];
  const time = (e: T) => new Date(e.starts_at).getTime();
  switch (sort) {
    case "price_asc":
      return list.sort(
        (a, b) => Number(a.ticket_price) - Number(b.ticket_price) || time(a) - time(b),
      );
    case "price_desc":
      return list.sort(
        (a, b) => Number(b.ticket_price) - Number(a.ticket_price) || time(a) - time(b),
      );
    case "filling_fast": {
      // Sold-out events go last; the fewer seats left, the higher.
      const k = (e: T) => (e.seats_available <= 0 ? Number.POSITIVE_INFINITY : e.seats_available);
      return list.sort((a, b) => k(a) - k(b) || time(a) - time(b));
    }
    default:
      return list.sort((a, b) => time(a) - time(b));
  }
}

export type PriceKey = "free" | "under500" | "500to2000" | "2000plus";
export const PRICE_PRESETS: {
  key: PriceKey;
  label: string;
  minPrice?: number;
  maxPrice?: number;
}[] = [
  { key: "free", label: "Free", minPrice: 0, maxPrice: 0 },
  { key: "under500", label: "Under ₹500", maxPrice: 499 },
  { key: "500to2000", label: "₹500–₹2,000", minPrice: 500, maxPrice: 2000 },
  { key: "2000plus", label: "₹2,000+", minPrice: 2000 },
];

export function priceRange(key: PriceKey): {
  minPrice: number | undefined;
  maxPrice: number | undefined;
} {
  const p = PRICE_PRESETS.find((x) => x.key === key)!;
  return { minPrice: p.minPrice, maxPrice: p.maxPrice };
}

export type Urgency = "sold_out" | "almost_gone" | "filling_fast" | "available";
/** Seat urgency from seats left (no capacity is stored, so thresholds are absolute). */
export function seatUrgency(seats: number): { level: Urgency; percent: number } {
  if (seats <= 0) return { level: "sold_out", percent: 100 };
  const percent = Math.max(5, Math.min(100, Math.round((1 - seats / 200) * 100)));
  if (seats <= 10) return { level: "almost_gone", percent };
  if (seats <= 50) return { level: "filling_fast", percent };
  return { level: "available", percent };
}

type Relatable = { id: string; category: string; city: string; starts_at: string };
/** Up to `limit` upcoming events sharing category or city, same-category first. */
export function relatedEvents<T extends Relatable>(
  current: Relatable,
  all: T[],
  limit = 3,
  now = new Date(),
): T[] {
  return all
    .filter(
      (e) =>
        e.id !== current.id &&
        new Date(e.starts_at) > now &&
        (e.category === current.category || e.city === current.city),
    )
    .sort(
      (a, b) =>
        Number(b.category === current.category) - Number(a.category === current.category) ||
        new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime(),
    )
    .slice(0, limit);
}

export type BookingTab = "all" | "upcoming" | "past" | "cancelled";
type FilterableBooking = {
  id: string;
  status: string;
  event: { name: string; venue: string; starts_at: string } | null;
};
export function filterBookings<T extends FilterableBooking>(
  list: T[],
  tab: BookingTab,
  query: string,
  now = new Date(),
): T[] {
  const q = query.trim().toLowerCase().replace(/^#/, "");
  return list.filter((b) => {
    if (!b.event) return false;
    const started = new Date(b.event.starts_at) <= now;
    if (tab === "cancelled" && b.status !== "cancelled") return false;
    if (tab === "upcoming" && (started || b.status === "cancelled")) return false;
    if (tab === "past" && (!started || b.status === "cancelled")) return false;
    if (!q) return true;
    return (
      b.event.name.toLowerCase().includes(q) ||
      b.event.venue.toLowerCase().includes(q) ||
      b.id.toLowerCase().startsWith(q)
    );
  });
}

const icsDate = (d: Date) =>
  d
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
const icsText = (s: string) =>
  s
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/([,;])/g, "\\$1");

/** iCalendar file for an event; assumes a 3-hour duration. */
export function buildIcs(
  e: {
    id: string;
    name: string;
    venue: string;
    city: string;
    starts_at: string;
    description?: string | null;
  },
  url: string,
  stamp = new Date(),
): string {
  const start = new Date(e.starts_at);
  const end = new Date(start.getTime() + 3 * 3600_000);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//FrontRow//Events//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${e.id}@frontrow`,
    `DTSTAMP:${icsDate(stamp)}`,
    `DTSTART:${icsDate(start)}`,
    `DTEND:${icsDate(end)}`,
    `SUMMARY:${icsText(e.name)}`,
    `LOCATION:${icsText(`${e.venue}, ${e.city}`)}`,
    `DESCRIPTION:${icsText(`${e.description ?? ""}\n${url}`.trim())}`,
    `URL:${url}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}
