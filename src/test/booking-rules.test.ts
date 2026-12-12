import { describe, expect, it } from "vitest";
import {
  canBook,
  canCancel,
  totalPrice,
  validateSeatsToAdd,
  validateTickets,
} from "@/lib/booking-rules";

const now = new Date("2027-01-01T10:00:00Z");
const future = { starts_at: "2027-02-01T10:00:00Z", seats_available: 10, ticket_price: 500 };

describe("canBook", () => {
  it("allows a future event with seats", () => expect(canBook(future, now).ok).toBe(true));
  it("blocks a sold-out event", () =>
    expect(canBook({ ...future, seats_available: 0 }, now).ok).toBe(false));
  it("blocks an event that already started", () =>
    expect(canBook({ ...future, starts_at: "2026-12-31T10:00:00Z" }, now).ok).toBe(false));
});

describe("validateTickets", () => {
  it("rejects zero", () => expect(validateTickets(0, 10).ok).toBe(false));
  it("rejects fractions", () => expect(validateTickets(1.5, 10).ok).toBe(false));
  it("rejects more than seats available", () => expect(validateTickets(11, 10).ok).toBe(false));
  it("accepts exactly the seats available", () => expect(validateTickets(10, 10).ok).toBe(true));
});

describe("totalPrice", () => {
  it("multiplies price by tickets", () => expect(totalPrice(499.5, 3)).toBe(1498.5));
});

describe("canCancel", () => {
  const b = { status: "confirmed", user_id: "u1" };
  it("lets the owner cancel before start", () =>
    expect(canCancel(b, future, "u1", now).ok).toBe(true));
  it("blocks other users", () => expect(canCancel(b, future, "u2", now).ok).toBe(false));
  it("blocks cancelling twice", () =>
    expect(canCancel({ ...b, status: "cancelled" }, future, "u1", now).ok).toBe(false));
  it("blocks after the event starts", () =>
    expect(canCancel(b, { starts_at: "2026-12-01T00:00:00Z" }, "u1", now).ok).toBe(false));
});

describe("validateSeatsToAdd", () => {
  it("rejects zero and accepts positive", () => {
    expect(validateSeatsToAdd(0).ok).toBe(false);
    expect(validateSeatsToAdd(50).ok).toBe(true);
  });
});

import { attendanceStatus } from "@/lib/booking-rules";
describe("attendanceStatus", () => {
  const past = { starts_at: "2026-12-31T10:00:00Z" };
  it("confirmed booking for a past event is attended", () =>
    expect(attendanceStatus({ status: "confirmed" }, past, now)).toBe("attended"));
  it("cancelled booking stays cancelled", () =>
    expect(attendanceStatus({ status: "cancelled" }, past, now)).toBe("cancelled"));
  it("confirmed booking for a future event is upcoming", () =>
    expect(attendanceStatus({ status: "confirmed" }, future, now)).toBe("upcoming"));
});
