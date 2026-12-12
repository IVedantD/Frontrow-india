import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import concert from "@/assets/concert.jpg.asset.json";
import conference from "@/assets/conference.jpg.asset.json";
import sports from "@/assets/sports.jpg.asset.json";
import theatre from "@/assets/theatre.jpg.asset.json";
import comedy from "@/assets/comedy.jpg.asset.json";
import festival from "@/assets/festival.jpg.asset.json";

export type EventRow = Database["public"]["Tables"]["events"]["Row"];
export type EventCategory = Database["public"]["Enums"]["event_category"];
export type BookingRow = Database["public"]["Tables"]["bookings"]["Row"];

export const CATEGORIES: EventCategory[] = [
  "concert",
  "conference",
  "sports",
  "theatre",
  "comedy",
  "festival",
];

const CATEGORY_ART: Record<EventCategory, string> = {
  concert: concert.url,
  conference: conference.url,
  sports: sports.url,
  theatre: theatre.url,
  comedy: comedy.url,
  festival: festival.url,
};

export function eventImage(e: Pick<EventRow, "image_url" | "category">): string {
  return e.image_url || CATEGORY_ART[e.category];
}

export function formatINR(n: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
}

/** Event times always use India Standard Time, including during server rendering. */
export function formatEventDate(value: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    ...options,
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

/** Search by name/venue/code, category, date range and price range. Upcoming only by default. */
export const eventsQuery = (f: EventFilters) =>
  queryOptions({
    queryKey: ["events", f],
    queryFn: async () => {
      let q = supabase.from("events").select("*").order("starts_at", { ascending: true });
      q = q.gte("starts_at", f.from ? new Date(f.from).toISOString() : new Date().toISOString());
      if (f.to) q = q.lte("starts_at", new Date(`${f.to}T23:59:59`).toISOString());
      if (f.q) {
        const term = f.q.replace(/[,%()]/g, " ").trim();
        if (term)
          q = q.or(
            `name.ilike.%${term}%,venue.ilike.%${term}%,city.ilike.%${term}%,event_code.ilike.%${term}%`,
          );
      }
      if (f.category && (CATEGORIES as string[]).includes(f.category))
        q = q.eq("category", f.category as EventCategory);
      if (f.city) q = q.eq("city", f.city);
      if (f.minPrice !== undefined) q = q.gte("ticket_price", f.minPrice);
      if (f.maxPrice !== undefined) q = q.lte("ticket_price", f.maxPrice);
      const { data, error } = await q;
      if (error) throw new Error(error.message);
      return data;
    },
  });

export const allEventsQuery = () =>
  queryOptions({
    queryKey: ["events", "all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .order("starts_at", { ascending: true });
      if (error) throw new Error(error.message);
      return data;
    },
  });

export const eventQuery = (id: string) =>
  queryOptions({
    queryKey: ["events", "one", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("events").select("*").eq("id", id).maybeSingle();
      if (error) throw new Error(error.message);
      return data;
    },
  });

export const myBookingsQuery = () =>
  queryOptions({
    queryKey: ["bookings", "me"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bookings")
        .select("*, event:events(*)")
        .order("booked_at", { ascending: false });
      if (error) throw new Error(error.message);
      return data;
    },
  });

/** Turn a database exception into a friendly message. */
export function friendlyError(e: unknown): string {
  const msg =
    e instanceof Error
      ? e.message
      : typeof e === "object" && e && "message" in e
        ? String((e as { message: unknown }).message)
        : "Something went wrong";
  if (msg.includes("events_event_code_key")) return "An event with this code already exists";
  return msg;
}

/** Cities offered in the search picker and city strip; values match events.city exactly. */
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
