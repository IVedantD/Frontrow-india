import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "@/hooks/use-auth";
import { BookDialog } from "@/components/encore/BookDialog";
import { TicketPass } from "@/components/encore/TicketPass";
import { AuthPage } from "@/pages/AuthPage";
import { ProfilePage } from "@/pages/ProfilePage";
import { isOnlineEvent } from "@/lib/events";
import type { EventRow } from "@/api/types";

afterEach(() => {
  cleanup();
});

function wrap(ui: React.ReactNode) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <AuthProvider>
        <MemoryRouter>{ui}</MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
}

const sampleEvent: EventRow = {
  id: "ev-1",
  event_code: "TEST-01",
  name: "Test Concert",
  venue: "Main Arena",
  city: "Mumbai",
  category: "concert",
  starts_at: new Date(Date.now() + 86400_000).toISOString(),
  ticket_price: 500,
  seats_available: 10,
  description: "Test show",
  image_url: null,
};

describe("BookDialog component", () => {
  it("disables the Book button with reason when sold out", () => {
    wrap(<BookDialog event={{ ...sampleEvent, seats_available: 0 }} disabledReason="Sold out" />);
    const btn = screen.getByRole("button", { name: "Sold out" });
    expect(btn).toBeDisabled();
  });

  it("enables the Book button when seats are available", () => {
    wrap(<BookDialog event={sampleEvent} disabledReason={null} />);
    const btn = screen.getByRole("button", { name: "Book" });
    expect(btn).toBeEnabled();
  });
});

describe("AuthPage component", () => {
  it("switches between Sign in and Register tabs", () => {
    wrap(<AuthPage />);
    expect(screen.queryByLabelText("Name")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Demo Admin/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Test User/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Register" }));
    expect(screen.getByLabelText("Name")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create account" })).toBeInTheDocument();
  });
});

describe("Live stream / online events", () => {
  it("detects online events by city or venue", () => {
    expect(isOnlineEvent({ city: "Online", venue: "Live Stream (HD)" })).toBe(true);
    expect(isOnlineEvent({ city: "Mumbai", venue: "Jio World Garden" })).toBe(false);
  });

  it("shows live stream QR instructions on TicketPass for online events", async () => {
    wrap(
      <TicketPass
        booking={{
          id: "bk-12345678",
          tickets: 2,
          total_price: 0,
          event: {
            name: "React 19 Workshop",
            venue: "Live Stream (HD)",
            city: "Online",
            starts_at: sampleEvent.starts_at,
            event_code: "ONL-01",
          },
        }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Pass/i }));
    expect(screen.getByText("Scan this QR to join live stream")).toBeInTheDocument();
    expect(await screen.findByAltText(/QR code for booking BK-12345/i)).toBeInTheDocument();
  });
});

describe("ProfilePage component", () => {
  it("renders personal details, change password fields, and My Bookings summary", () => {
    wrap(<ProfilePage />);
    expect(screen.getByLabelText(/Email ID/i)).toBeDisabled();
    expect(screen.getByLabelText(/Full name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Mobile number/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Current password/i)).toBeInTheDocument();
    expect(screen.getByLabelText("New password")).toBeInTheDocument();
    expect(screen.getByLabelText(/Retype new password/i)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "My Bookings" })).toBeInTheDocument();
  });
});

