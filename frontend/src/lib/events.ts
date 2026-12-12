import { queryOptions } from "@tanstack/react-query";
import { apiRequest } from "@/api/client";
import type { BookingWithEvent, EventCategory, EventRow } from "@/api/types";
export type { EventRow, EventCategory, BookingWithEvent };

export const CATEGORIES: EventCategory[] = [
  "concert",
  "conference",
  "sports",
  "theatre",
  "comedy",
  "festival",
];

const CATEGORY_ART: Record<EventCategory, string> = {
  concert: "/images/concert.jpg",
  conference: "/images/conference.jpg",
  sports: "/images/sports.jpg",
  theatre: "/images/theatre.jpg",
  comedy: "/images/comedy.jpg",
  festival: "/images/festival.jpg",
};

export function eventImage(e: Pick<EventRow, "image_url" | "category">): string {
  return e.image_url || CATEGORY_ART[e.category];
}

export function isOnlineEvent(e: Pick<EventRow, "city" | "venue">): boolean {
  const city = e.city.trim().toLowerCase();
  const venue = e.venue.trim().toLowerCase();
  return city === "online" || venue.includes("live stream") || venue.includes("livestream");
}

export function formatINR(n: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
}

export function formatEventDate(value: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

export interface EventFilters {
  q?: string | undefined;
  category?: string | undefined;
  city?: string | undefined;
  from?: string | undefined;
  to?: string | undefined;
  minPrice?: number | undefined;
  maxPrice?: number | undefined;
}

function buildSearchParams(f: EventFilters): string {
  const sp = new URLSearchParams();
  if (f.q?.trim()) sp.set("q", f.q.trim());
  if (f.category) sp.set("category", f.category);
  if (f.city) sp.set("city", f.city);
  if (f.from) sp.set("from", f.from);
  if (f.to) sp.set("to", f.to);
  if (f.minPrice !== undefined) sp.set("minPrice", String(f.minPrice));
  if (f.maxPrice !== undefined) sp.set("maxPrice", String(f.maxPrice));
  return sp.toString();
}

function hasActiveFilters(f: EventFilters): boolean {
  return Boolean(
    f.q?.trim() ||
      f.category ||
      f.city ||
      f.from ||
      f.to ||
      f.minPrice !== undefined ||
      f.maxPrice !== undefined,
  );
}

/** Upcoming events list or filtered search via REST API. */
export const eventsQuery = (f: EventFilters) =>
  queryOptions({
    queryKey: ["events", f],
    queryFn: async () => {
      if (!hasActiveFilters(f)) {
        return apiRequest<EventRow[]>("/api/events");
      }
      const qs = buildSearchParams(f);
      return apiRequest<EventRow[]>(`/api/events/search?${qs}`);
    },
  });

export const allEventsQuery = () =>
  queryOptions({
    queryKey: ["events", "all"],
    queryFn: () => apiRequest<EventRow[]>("/api/events?includePast=true"),
  });

export const pastEventsQuery = () =>
  queryOptions({
    queryKey: ["events", "past"],
    queryFn: () => apiRequest<EventRow[]>("/api/events/past"),
  });

export const eventQuery = (id: string) =>
  queryOptions({
    queryKey: ["events", "one", id],
    queryFn: () => apiRequest<EventRow>(`/api/events/${encodeURIComponent(id)}`),
  });

export const myBookingsQuery = () =>
  queryOptions({
    queryKey: ["bookings", "me"],
    queryFn: () => apiRequest<BookingWithEvent[]>("/api/bookings/me"),
  });

export function friendlyError(e: unknown): string {
  if (e instanceof Error) return e.message;
  if (typeof e === "object" && e !== null && "message" in e) {
    return String((e as { message: unknown }).message);
  }
  return "Something went wrong";
}

export const CITIES = [
  "Online",
  "New Delhi",
  "Mumbai",
  "Bengaluru",
  "Pune",
  "Hyderabad",
  "Kolkata",
  "Goa",
] as const;

