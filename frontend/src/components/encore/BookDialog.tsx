import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Download, Minus, Plus, Ticket, Zap } from "lucide-react";
import { toast } from "sonner";
import { apiRequest } from "@/api/client";
import type { BookingRow } from "@/api/types";
import { useAuth } from "@/hooks/use-auth";
import { bookingPricing, validateTickets } from "@/lib/booking-rules";
import {
  formatEventDate,
  formatINR,
  friendlyError,
  myBookingsQuery,
  type EventRow,
} from "@/lib/events";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SeatMeter } from "./SeatMeter";

const PRESETS = [1, 2, 4, 6];
type Booked = {
  id: string;
  tickets: number;
  unit_price: number;
  total_price: number;
  discount_percent: number;
  discount_amount: number;
};

export function BookDialog({
  event,
  disabledReason,
  size = "default",
}: {
  event: EventRow;
  disabledReason: string | null;
  size?: "default" | "lg";
}) {
  const [open, setOpen] = useState(false);
  const [tickets, setTickets] = useState(1);
  const [booked, setBooked] = useState<Booked | null>(null);
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const history = useQuery({ ...myBookingsQuery(), enabled: !!user && open });
  const max = Math.min(event.seats_available, 10);
  const check = validateTickets(tickets, event.seats_available);
  const price = Number(event.ticket_price);
  const pricing = bookingPricing(price, tickets, history.data?.length ?? 1);

  const book = useMutation({
    mutationFn: () =>
      apiRequest<BookingRow>(`/api/events/${encodeURIComponent(event.id)}/book`, {
        method: "POST",
        body: JSON.stringify({ tickets }),
      }),
    onSuccess: async (data) => {
      setBooked({
        id: data.id,
        tickets: data.tickets,
        unit_price: Number(data.unit_price),
        total_price: Number(data.total_price),
        discount_percent: Number(data.discount_percent ?? pricing.discountPercent),
        discount_amount: Number(data.discount_amount ?? pricing.discountAmount),
      });
      qc.invalidateQueries({ queryKey: ["events"] });
      await qc.refetchQueries({ queryKey: ["bookings", "me"], type: "active" });
    },
    onError: (e) => toast.error(friendlyError(e)),
  });

  function onOpenChange(o: boolean) {
    setOpen(o);
    if (!o) {
      setBooked(null);
      setTickets(1);
    }
  }

  async function getTicket() {
    if (!booked?.id || !user) return;
    const { downloadTicket } = await import("@/lib/ticket-pdf");
    await downloadTicket({
      bookingId: booked.id,
      holder: user.name || user.email || "Guest",
      tickets: booked.tickets,
      unitPrice: booked.unit_price,
      total: booked.total_price,
      event,
    });
  }

  return (
    <>
      <Button
        onClick={() => (user ? setOpen(true) : navigate("/auth"))}
        disabled={!!disabledReason}
        size={size}
        className="rounded-full bg-stage px-5 font-semibold text-primary-foreground shadow-glow disabled:bg-none disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none"
      >
        {disabledReason ?? "Book"}
      </Button>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="overflow-hidden border-border p-0 sm:max-w-md">
          <div className="bg-stage p-5 text-primary-foreground">
            <DialogHeader>
              <DialogTitle className="font-display text-2xl">
                {booked ? "You're in!" : event.name}
              </DialogTitle>
              <DialogDescription className="text-primary-foreground/85">
                {booked
                  ? event.name
                  : `${event.venue}, ${event.city} · ${formatEventDate(event.starts_at)}`}
              </DialogDescription>
            </DialogHeader>
          </div>
          <div className="relative overflow-hidden px-6 pb-5 pt-6">
            <div className="absolute inset-x-0 top-0 flex -translate-y-1/2 justify-between">
              <span className="-ml-3 size-6 rounded-full bg-background" />
              <span className="mx-4 flex-1 self-center border-t-2 border-dashed border-border" />
              <span className="-mr-3 size-6 rounded-full bg-background" />
            </div>

            {booked ? (
              <div className="animate-rise text-center">
                <span className="relative mx-auto grid size-16 place-items-center">
                  <span className="absolute inset-0 animate-ping rounded-full bg-success/30" />
                  <span className="relative grid size-16 place-items-center rounded-full bg-success/15 text-success">
                    <CheckCircle2 className="size-8" />
                  </span>
                </span>
                <p className="mt-4 font-display text-xl font-bold">Booking confirmed</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {booked.tickets} ticket{booked.tickets > 1 ? "s" : ""} ·{" "}
                  {formatINR(booked.total_price)}
                </p>
                {booked.discount_amount > 0 && (
                  <p className="mt-1 text-xs font-semibold text-success">
                    {booked.discount_percent}% first-booking offer applied — saved{" "}
                    {formatINR(booked.discount_amount)}
                  </p>
                )}
                {booked.id && (
                  <p className="mt-1 font-mono text-xs text-muted-foreground">
                    Booking #{booked.id.slice(0, 8).toUpperCase()}
                  </p>
                )}
                <div className="mt-6 grid gap-2 sm:grid-cols-2">
                  <Button
                    onClick={getTicket}
                    disabled={!booked.id}
                    className="h-11 rounded-full bg-stage font-semibold text-primary-foreground shadow-glow"
                  >
                    <Download className="size-4" /> Download E-Ticket
                  </Button>
                  <Button asChild variant="outline" className="h-11 rounded-full">
                    <Link to="/bookings" onClick={() => onOpenChange(false)}>
                      Go to My Bookings
                    </Link>
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <p className="text-sm text-muted-foreground">How many tickets?</p>
                <div
                  className="mt-3 flex flex-wrap gap-2"
                  role="group"
                  aria-label="Quick ticket count"
                >
                  {PRESETS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      disabled={n > max}
                      onClick={() => setTickets(n)}
                      aria-pressed={tickets === n}
                      className={`size-11 rounded-xl border font-display font-bold transition-all disabled:opacity-30 ${tickets === n ? "border-transparent bg-stage text-primary-foreground shadow-glow" : "border-border bg-card hover:border-primary/50"}`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Button
                      variant="outline"
                      size="icon"
                      className="rounded-full"
                      aria-label="Fewer tickets"
                      onClick={() => setTickets((t) => Math.max(1, t - 1))}
                      disabled={tickets <= 1}
                    >
                      <Minus className="size-4" />
                    </Button>
                    <span
                      className="w-10 text-center font-display text-3xl font-bold"
                      aria-live="polite"
                    >
                      {tickets}
                    </span>
                    <Button
                      variant="outline"
                      size="icon"
                      className="rounded-full"
                      aria-label="More tickets"
                      onClick={() => setTickets((t) => Math.min(max, t + 1))}
                      disabled={tickets >= max}
                    >
                      <Plus className="size-4" />
                    </Button>
                  </div>
                  <span className="text-xs text-muted-foreground">Max {max} per booking</span>
                </div>
                <div className="mt-4">
                  <SeatMeter seats={event.seats_available} />
                </div>
                <div className="mt-5 space-y-2 rounded-2xl bg-muted p-4 text-sm">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Ticket price</span>
                    <span>{formatINR(price)}</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>Quantity</span>
                    <span>× {tickets}</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>Subtotal</span>
                    <span>{formatINR(pricing.subtotal)}</span>
                  </div>
                  {history.isPending && (
                    <div className="flex justify-between text-muted-foreground">
                      <span>First-booking offer</span>
                      <span>Checking…</span>
                    </div>
                  )}
                  {pricing.discountAmount > 0 && (
                    <div className="flex justify-between font-semibold text-success">
                      <span>First-booking offer ({pricing.discountPercent}%)</span>
                      <span>−{formatINR(pricing.discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-dashed border-border pt-2 font-display text-lg font-bold">
                    <span>Total payable</span>
                    <span>{formatINR(pricing.total)}</span>
                  </div>
                </div>
                <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Zap className="size-3.5 text-accent" /> Instant confirmation · free cancellation
                  until showtime
                </p>
                {!check.ok && <p className="mt-3 text-sm text-destructive">{check.reason}</p>}
                <Button
                  className="mt-5 h-12 w-full rounded-full bg-stage text-base font-semibold text-primary-foreground shadow-glow"
                  disabled={!check.ok || book.isPending || history.isPending}
                  onClick={() => book.mutate()}
                >
                  <Ticket className="size-4" />{" "}
                  {book.isPending
                    ? "Booking…"
                    : `Confirm ${tickets} ticket${tickets > 1 ? "s" : ""} · ${formatINR(pricing.total)}`}
                </Button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
