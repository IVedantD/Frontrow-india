import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { toast } from "sonner";
import { useState } from "react";
import { z } from "zod";
import { filterBookings, type BookingTab } from "@/lib/discovery";
import { TicketPass } from "@/components/encore/TicketPass";
import { Input } from "@/components/ui/input";
import {
  CheckCircle2,
  Download,
  History,
  MapPin,
  TicketX,
  XCircle,
  Clock,
  Search,
} from "lucide-react";
import { downloadTicket } from "@/lib/ticket-pdf";
import { useAuth } from "@/hooks/use-auth";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { attendanceStatus, canCancel, hasStarted } from "@/lib/booking-rules";
import { eventImage, formatINR, friendlyError, myBookingsQuery } from "@/lib/events";
import { Button } from "@/components/ui/button";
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

const TABS: { key: BookingTab; label: string }[] = [
  { key: "all", label: "All" },
  { key: "upcoming", label: "Upcoming" },
  { key: "past", label: "Past" },
  { key: "cancelled", label: "Cancelled" },
];

export const Route = createFileRoute("/_authenticated/bookings")({
  validateSearch: z.object({ tab: z.string().optional(), q: z.string().optional() }),
  loader: ({ context }) => context.queryClient.ensureQueryData(myBookingsQuery()),
  head: () => ({
    meta: [
      { title: "My Bookings — Encore" },
      { name: "description", content: "Your tickets for upcoming live events." },
      { property: "og:title", content: "My Bookings — Encore" },
      { property: "og:description", content: "Your tickets for upcoming live events." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BookingsPage,
  errorComponent: ({ error }) => (
    <div className="p-10 text-center text-destructive">
      {error instanceof Error ? error.message : "Error"}
    </div>
  ),
  notFoundComponent: () => <div className="p-10 text-center">Not found</div>,
});

function BookingsPage() {
  const { data: bookings } = useSuspenseQuery(myBookingsQuery());
  const qc = useQueryClient();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const tab: BookingTab = TABS.some((t) => t.key === search.tab)
    ? (search.tab as BookingTab)
    : "all";
  const shown = filterBookings(bookings, tab, search.q ?? "");
  const { user } = useAuth();
  const [receipt, setReceipt] = useState<{
    ref: string;
    name: string;
    tickets: number;
    amount: number;
  } | null>(null);
  const cancel = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase.rpc("cancel_booking", { _booking_id: id });
      if (error) throw error;
      return data;
    },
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
  const past = shown.filter((b) => b.event && hasStarted(b.event));
  const upcoming = shown.filter((b) => b.event && !hasStarted(b.event));
  const spent = confirmed.reduce((s, b) => s + Number(b.total_price), 0);

  async function getTicket(b: (typeof bookings)[number]) {
    if (!b.event) return;
    const { data: prof } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("user_id", b.user_id)
      .maybeSingle();
    await downloadTicket({
      bookingId: b.id,
      holder: prof?.full_name || user?.email || "Guest",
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

      {bookings.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-dashed border-border p-16 text-center">
          <p className="font-display text-2xl">No tickets yet.</p>
          <Button asChild className="mt-5 rounded-full bg-stage text-primary-foreground">
            <Link to="/">Find a show</Link>
          </Button>
        </div>
      ) : (
        <>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div
              className="flex gap-1 overflow-x-auto rounded-full border border-border bg-card p-1"
              role="tablist"
              aria-label="Filter bookings"
            >
              {TABS.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.key}
                  onClick={() =>
                    navigate({
                      to: ".",
                      search: (p) => ({ ...p, tab: t.key === "all" ? undefined : t.key }),
                      replace: true,
                      resetScroll: false,
                    })
                  }
                  className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${tab === t.key ? "bg-stage text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <label className="relative sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search.q ?? ""}
                placeholder="Event, venue or #booking ref"
                aria-label="Search bookings"
                className="rounded-full pl-9"
                onChange={(e) =>
                  navigate({
                    to: ".",
                    search: (p) => ({ ...p, q: e.target.value || undefined }),
                    replace: true,
                    resetScroll: false,
                  })
                }
              />
            </label>
          </div>
          {shown.length === 0 && (
            <p className="mt-8 rounded-3xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
              No bookings match.
            </p>
          )}
          {upcoming.length > 0 && (
            <h2 className="mt-8 font-display text-2xl font-bold">Upcoming</h2>
          )}
          <ul className="mt-5 space-y-5">
            {upcoming.map((b, i) => {
              const ev = b.event;
              if (!ev) return null;
              const d = new Date(ev.starts_at);
              const can = canCancel(b, ev, b.user_id);
              const cancelled = b.status === "cancelled";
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
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${cancelled ? "bg-muted text-muted-foreground" : "bg-success/15 text-success"}`}
                      >
                        {b.status}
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
                      <Link
                        to="/events/$eventId"
                        params={{ eventId: ev.id }}
                        className="hover:text-primary"
                      >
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
                      {Number(b.discount_amount) > 0 && (
                        <p className="mt-1 text-xs font-semibold text-success">
                          Saved {formatINR(Number(b.discount_amount))} · first-booking offer
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2 sm:justify-end">
                      {!cancelled && (
                        <Button
                          size="sm"
                          className="rounded-full bg-stage text-primary-foreground"
                          onClick={() => getTicket(b)}
                        >
                          <Download className="size-4" /> Ticket
                        </Button>
                      )}
                      {!cancelled && <TicketPass booking={{ ...b, event: ev }} />}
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
                                Your {b.tickets} ticket{b.tickets > 1 ? "s" : ""} for {ev.name} will
                                be released and {formatINR(Number(b.total_price))} refunded to your
                                original payment method. This can't be undone.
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
          {past.length > 0 && (
            <section className="mt-14">
              <div className="flex items-center gap-2">
                <History className="size-5 text-primary" />
                <h2 className="font-display text-2xl font-bold">Past events</h2>
                <span className="text-sm text-muted-foreground">({past.length})</span>
              </div>
              <ul className="mt-5 grid gap-4 sm:grid-cols-2">
                {past.map((b) => {
                  const ev = b.event!;
                  const att = attendanceStatus(b, ev);
                  const attended = att === "attended";
                  return (
                    <li
                      key={b.id}
                      className="grid grid-cols-[88px_minmax(0,1fr)] overflow-hidden rounded-2xl border border-border bg-card"
                    >
                      <img
                        src={eventImage(ev)}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover grayscale"
                      />
                      <div className="min-w-0 p-4">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${attended ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"}`}
                        >
                          {attended ? (
                            <CheckCircle2 className="size-3" />
                          ) : (
                            <XCircle className="size-3" />
                          )}
                          {attended ? "Attended" : "Cancelled · not attended"}
                        </span>
                        <h3 className="mt-2 truncate font-display text-lg font-semibold">
                          <Link
                            to="/events/$eventId"
                            params={{ eventId: ev.id }}
                            className="hover:text-primary"
                          >
                            {ev.name}
                          </Link>
                        </h3>
                        <p className="truncate text-xs text-muted-foreground">
                          {ev.venue}, {ev.city} ·{" "}
                          {format(new Date(ev.starts_at), "d MMM yyyy, h:mm a")}
                        </p>
                        <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-dashed border-border pt-3 text-xs">
                          <div>
                            <dt className="text-muted-foreground">Booking</dt>
                            <dd className="font-mono font-semibold">
                              #{b.id.slice(0, 8).toUpperCase()}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-muted-foreground">Tickets</dt>
                            <dd className="font-semibold">
                              {b.tickets} × {formatINR(Number(b.unit_price))}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-muted-foreground">Total</dt>
                            <dd className="font-semibold">{formatINR(Number(b.total_price))}</dd>
                          </div>
                        </dl>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </>
      )}
      <Dialog open={!!receipt} onOpenChange={(o) => !o && setReceipt(null)}>
        <DialogContent className="rounded-3xl text-center">
          <DialogHeader className="items-center">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-success/15 text-success">
              <CheckCircle2 className="size-7" />
            </span>
            <DialogTitle className="font-display text-2xl">Booking cancelled</DialogTitle>
            <DialogDescription>
              Your {receipt?.tickets} ticket{receipt && receipt.tickets > 1 ? "s" : ""} for{" "}
              {receipt?.name} are cancelled and the seats are released.
            </DialogDescription>
          </DialogHeader>
          <dl className="mt-2 grid grid-cols-2 gap-3 rounded-2xl border border-dashed border-border p-4 text-left text-sm">
            <div>
              <dt className="text-xs text-muted-foreground">Booking</dt>
              <dd className="font-mono font-semibold">#{receipt?.ref}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Refund amount</dt>
              <dd className="font-semibold">{formatINR(receipt?.amount ?? 0)}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-xs text-muted-foreground">Refund status</dt>
              <dd className="mt-1">
                <RefundBadge status="pending" amount={receipt?.amount ?? 0} />
              </dd>
            </div>
          </dl>
          <p className="text-xs text-muted-foreground">
            Refunds usually reach your original payment method in 5–7 business days.
          </p>
          <Button
            onClick={() => setReceipt(null)}
            className="mt-2 rounded-full bg-stage text-primary-foreground"
          >
            Done
          </Button>
        </DialogContent>
      </Dialog>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <p className="text-xs uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-1 truncate font-display text-xl font-bold sm:text-2xl">{value}</p>
    </div>
  );
}

function RefundBadge({ status, amount }: { status: string; amount: number }) {
  const done = status === "refunded";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${done ? "bg-success/15 text-success" : "bg-accent/15 text-accent"}`}
    >
      {done ? <CheckCircle2 className="size-3" /> : <Clock className="size-3" />}
      {done ? "Refunded" : "Refund pending"} · {formatINR(amount)}
    </span>
  );
}
