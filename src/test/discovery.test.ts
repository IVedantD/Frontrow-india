import { describe, expect, it } from "vitest";
import {
  buildIcs,
  filterBookings,
  priceRange,
  relatedEvents,
  seatUrgency,
  sortEvents,
} from "@/lib/discovery";

const ev = (
  id: string,
  price: number,
  seats: number,
  day: number,
  category = "concert",
  city = "Mumbai",
) => ({
  id,
  ticket_price: price,
  seats_available: seats,
  starts_at: `2027-01-${String(day).padStart(2, "0")}T18:00:00Z`,
  category,
  city,
  name: id,
  venue: "Hall",
});

describe("sortEvents", () => {
  const list = [ev("a", 900, 100, 3), ev("b", 300, 0, 1), ev("c", 1500, 5, 2)];
  it("soonest by date", () =>
    expect(sortEvents(list, undefined).map((e) => e.id)).toEqual(["b", "c", "a"]));
  it("price low to high", () =>
    expect(sortEvents(list, "price_asc").map((e) => e.id)).toEqual(["b", "a", "c"]));
  it("price high to low", () =>
    expect(sortEvents(list, "price_desc").map((e) => e.id)).toEqual(["c", "a", "b"]));
  it("filling fast puts fewest seats first and sold out last", () =>
    expect(sortEvents(list, "filling_fast").map((e) => e.id)).toEqual(["c", "a", "b"]));
});

describe("priceRange", () => {
  it("free is exactly 0", () => expect(priceRange("free")).toEqual({ minPrice: 0, maxPrice: 0 }));
  it("under 500", () =>
    expect(priceRange("under500")).toEqual({ minPrice: undefined, maxPrice: 499 }));
  it("500 to 2000", () =>
    expect(priceRange("500to2000")).toEqual({ minPrice: 500, maxPrice: 2000 }));
  it("2000+", () =>
    expect(priceRange("2000plus")).toEqual({ minPrice: 2000, maxPrice: undefined }));
});

describe("seatUrgency", () => {
  it("sold out", () => expect(seatUrgency(0).level).toBe("sold_out"));
  it("almost gone at 10 or fewer", () => expect(seatUrgency(10).level).toBe("almost_gone"));
  it("filling fast up to 50", () => expect(seatUrgency(50).level).toBe("filling_fast"));
  it("available above 50", () => expect(seatUrgency(51).level).toBe("available"));
});

describe("relatedEvents", () => {
  const now = new Date("2026-12-31T00:00:00Z");
  const cur = ev("x", 1, 1, 5);
  const all = [
    cur,
    ev("city", 1, 1, 2, "sports", "Mumbai"),
    ev("cat", 1, 1, 9, "concert", "Pune"),
    ev("none", 1, 1, 1, "sports", "Goa"),
    { ...ev("old", 1, 1, 1), starts_at: "2026-01-01T00:00:00Z" },
  ];
  it("excludes current, unrelated and past; same category first", () =>
    expect(relatedEvents(cur, all, 3, now).map((e) => e.id)).toEqual(["cat", "city"]));
});

describe("filterBookings", () => {
  const now = new Date("2027-01-02T00:00:00Z");
  const b = (id: string, status: string, day: number, name = "Show") => ({
    id,
    status,
    event: { name, venue: "Hall", starts_at: `2027-01-0${day}T18:00:00Z` },
  });
  const list = [
    b("aaa111", "confirmed", 5, "Jazz Night"),
    b("bbb222", "confirmed", 1),
    b("ccc333", "cancelled", 5),
  ];
  it("upcoming excludes cancelled and past", () =>
    expect(filterBookings(list, "upcoming", "", now).map((x) => x.id)).toEqual(["aaa111"]));
  it("past", () =>
    expect(filterBookings(list, "past", "", now).map((x) => x.id)).toEqual(["bbb222"]));
  it("cancelled", () =>
    expect(filterBookings(list, "cancelled", "", now).map((x) => x.id)).toEqual(["ccc333"]));
  it("search by name or #reference", () => {
    expect(filterBookings(list, "all", "jazz", now).map((x) => x.id)).toEqual(["aaa111"]);
    expect(filterBookings(list, "all", "#BBB", now).map((x) => x.id)).toEqual(["bbb222"]);
  });
});

describe("buildIcs", () => {
  const ics = buildIcs(
    {
      id: "e1",
      name: "Rock, Live",
      venue: "Arena",
      city: "Pune",
      starts_at: "2027-01-05T18:00:00Z",
    },
    "https://x/e1",
    new Date("2027-01-01T00:00:00Z"),
  );
  it("has start and 3h end in UTC", () => {
    expect(ics).toContain("DTSTART:20270105T180000Z");
    expect(ics).toContain("DTEND:20270105T210000Z");
  });
  it("escapes commas", () => expect(ics).toContain("SUMMARY:Rock\\, Live"));
});
