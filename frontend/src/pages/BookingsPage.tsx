import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { toast } from "sonner";
import { CheckCircle2, Clock, Download, MapPin, Search, TicketX, XCircle } from "lucide-react";
import { apiRequest } from "@/api/client";
import type { BookingRow } from "@/api/types";
import { useAuth } from "@/hooks/use-auth";
import { attendanceStatus, canCancel } from "@/lib/booking-rules";
import { filterBookings, type BookingTab } from "@/lib/discovery";
import { eventImage, formatINR, friendlyError, myBookingsQuery } from "@/lib/events";
import { downloadTicket } from "@/lib/ticket-pdf";
import { TicketPass } from "@/components/encore/TicketPass";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";

const TABS: { key: BookingTab; label: string }[] = [
  { key: "all", label: "All" },
  { key: "upcoming", label: "Upcoming" },
  { key: "past", label: "Past" },
  { key: "cancelled", label: "Cancelled" },
];

export function BookingsPage() {
  const { data: bookings = [], isLoading } = useQuery(myBookingsQuery());
  const qc = useQueryClient();
  const { user } = useAuth();
  const [tab, setTab] = useState<BookingTab>("all");
  const [query, setQuery] = useState("");
  const [receipt, setReceipt] = useState<{
    ref: string;
    name: string;
    tickets: number;
    amount: number;
  } | null>(null);

  const cancel = useMutation({
    mutationFn: (id: string) =>
      apiRequest<BookingRow>(`/api/bookings/${encodeURIComponent(id)}/cancel`, {
        method: "POST",
      }),
    onSuccess: (b, id) => {
      const ev = bookings.find((x) => x.id === id)?.event;
      setReceipt({
        ref: id.slice(0, 8).toUpperCase(),
        name: ev?.name ?? "your event",
        tickets: b?.tickets ?? 0,
        amount: Number(b?.refund_amount ?? b?.total_price ?? 0),
      });
      qc.invalidateQueries({ queryKey: ["bookings"] });
      qc.invalidateQueries({ queryKey: ["events"] });
    },
    onError: (e) => toast.error(friendlyError(e)),
  });

  const confirmed = bookings.filter((b) => b.status === "confirmed");
  const spent = confirmed.reduce((s, b) => s + Number(b.total_price), 0);
  const filtered = filterBookings(bookings, tab, query);

  async function getTicket(b: (typeof bookings)[number]) {
    if (!b.event) return;
    await downloadTicket({
      bookingId: b.id,
      holder: user?.name || user?.email || "Guest",
      tickets: b.tickets,
      unitPrice: Number(b.unit_price),
      total: Number(b.total_price),
      event: b.event,
    });
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">Your wallet</p>
      <h1 className="mt-2 font-display text-4xl font-bold">My Bookings</h1>
      <div className="mt-6 grid grid-cols-3 gap-3">
        <Stat label="Active" value={String(confirmed.length)} />
        <Stat label="Tickets" value={String(confirmed.reduce((s, b) => s + b.tickets, 0))} />
        <Stat label="Spent" value={formatINR(spent)} />
      </div>

      {isLoading ? (
        <div className="mt-8 space-y-4">
          <Skeleton className="h-36 w-full rounded-3xl" />
          <Skeleton className="h-36 w-full rounded-3xl" />
        </div>
      ) : bookings.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-dashed border-border p-16 text-center">
          <p className="font-display text-2xl">No tickets yet.</p>
          <Button asChild className="mt-5 rounded-full bg-stage text-primary-foreground">
            <Link to="/">Find a show</Link>
          </Button>
        </div>
      ) : (
        <>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter bookings">
              {TABS.map((t) => (
                <button
                  key={t.key}
                  role="tab"
                  type="button"
                  aria-selected={tab === t.key}
                  onClick={() => setTab(t.key)}
                  className={`rounded-full px-4 py-1.5 text-sm font-medium transition-all ${
                    tab === t.key
                      ? "bg-stage text-primary-foreground shadow-glow"
                      : "border border-border bg-card text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <label className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search event, venue or #ref"
                aria-label="Search bookings"
                className="rounded-full pl-9"
              />
            </label>
          </div>

          {filtered.length === 0 ? (
            <div className="mt-8 rounded-3xl border border-dashed border-border p-12 text-center text-muted-foreground">
              No bookings match your current filter.
            </div>
          ) : (
            <ul className="mt-6 space-y-5">
              {filtered.map((b, i) => {
                const ev = b.event;
                if (!ev) return null;
                const d = new Date(ev.starts_at);
                const can = canCancel(b, ev, user?.id ?? b.user_id);
                const cancelled = b.status === "cancelled";
                const att = attendanceStatus(b, ev);
                return (
                  <li
                    key={b.id}
                    className={`animate-rise relative grid overflow-hidden rounded-3xl border border-border bg-card sm:grid-cols-[200px_minmax(0,1fr)_auto] ${cancelled ? "opacity-60" : ""}`}
                    style={{ animationDelay: `${i * 50}ms` }}
                  >
                    <img
                      src={eventImage(ev)}
                      alt=""
                      loading="lazy"
                      className={`h-40 w-full object-cover sm:h-full ${cancelled ? "grayscale" : ""}`}
                    />
                    <div className="min-w-0 p-5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                            cancelled
                              ? "bg-muted text-muted-foreground"
                              : att === "attended"
                                ? "bg-accent/15 text-accent"
                                : "bg-success/15 text-success"
                          }`}
                        >
                          {cancelled ? "cancelled" : att === "attended" ? "attended" : b.status}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          #{b.id.slice(0, 8).toUpperCase()}
                        </span>
                        {cancelled && b.refund_status && (
                          <RefundBadge
                            status={b.refund_status}
                            amount={Number(b.refund_amount ?? b.total_price)}
                          />
                        )}
                      </div>
                      <h2 className="mt-2 truncate font-display text-xl font-semibold">
                        <Link to={`/events/${ev.id}`} className="hover:text-primary">
                          {ev.name}
                        </Link>
                      </h2>
                      <p className="mt-1 flex items-center gap-1.5 truncate text-sm text-muted-foreground">
                        <MapPin className="size-3.5 shrink-0" />
                        {ev.venue}, {ev.city}
                      </p>
                      <p className="mt-1 text-sm">{format(d, "EEE d MMM yyyy · h:mm a")}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Booked {format(new Date(b.booked_at), "d MMM, h:mm a")}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-4 border-t border-dashed border-border p-5 sm:flex-col sm:items-end sm:justify-center sm:border-l sm:border-t-0">
                      <div className="sm:text-right">
                        <p className="text-xs text-muted-foreground">
                          {b.tickets} × {formatINR(Number(b.unit_price))}
                        </p>
                        <p className="font-display text-2xl font-bold">
                          {formatINR(Number(b.total_price))}
                        </p>
                        {Number(b.discount_amount ?? 0) > 0 && (
                          <p className="text-[11px] font-medium text-success">
                            {b.discount_percent}% off · saved {formatINR(Number(b.discount_amount))}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2 sm:justify-end">
                        {!cancelled && <TicketPass booking={{ ...b, event: ev }} />}
                        {!cancelled && (
                          <Button
                            size="sm"
                            className="rounded-full bg-stage text-primary-foreground"
                            onClick={() => getTicket(b)}
                          >
                            <Download className="size-4" /> Ticket
                          </Button>
                        )}
                        {can.ok ? (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="outline" size="sm" className="rounded-full">
                                <TicketX className="size-4" /> Cancel
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Cancel this booking?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Your {b.tickets} ticket{b.tickets > 1 ? "s" : ""} for {ev.name}{" "}
                                  will be released and {formatINR(Number(b.total_price))} refunded.
                                  This can't be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Keep tickets</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => cancel.mutate(b.id)}
                                  className="bg-destructive text-destructive-foreground"
                                >
                                  Cancel booking
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        ) : (
                          !cancelled && (
                            <span className="text-xs text-muted-foreground">{can.reason}</span>
                          )
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      <Dialog open={!!receipt} onOpenChange={(o) => !o && setReceipt(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-display text-xl">
              <XCircle className="size-5 text-destructive" /> Booking cancelled
            </DialogTitle>
            <DialogDescription>
              Ref #{receipt?.ref} · {receipt?.name}
            </DialogDescription>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            {receipt?.tickets} ticket{(receipt?.tickets ?? 0) > 1 ? "s" : ""} returned to the event.
            Refund of <span className="font-semibold text-foreground">{formatINR(receipt?.amount ?? 0)}</span>{" "}
            marked as pending.
          </p>
        </DialogContent>
      </Dialog>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <p className="text-xs uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-xl font-bold sm:text-2xl">{value}</p>
    </div>
  );
}

function RefundBadge({ status, amount }: { status: string; amount: number }) {
  const done = status === "refunded";
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground">
      {done ? <CheckCircle2 className="size-3 text-success" /> : <Clock className="size-3 text-accent" />}
      {done ? "Refunded" : "Refund pending"} · {formatINR(amount)}
    </span>
  );
}

