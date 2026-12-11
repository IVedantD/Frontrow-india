import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { toast } from "sonner";
import { CheckCircle2, History, MapPin, TicketX, XCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { attendanceStatus, canCancel, hasStarted } from "@/lib/booking-rules";
import { eventImage, formatINR, friendlyError, myBookingsQuery } from "@/lib/events";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/_authenticated/bookings")({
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
  errorComponent: ({ error }) => <div className="p-10 text-center text-destructive">{error instanceof Error ? error.message : "Error"}</div>,
  notFoundComponent: () => <div className="p-10 text-center">Not found</div>,
});

function BookingsPage() {
  const { data: bookings } = useSuspenseQuery(myBookingsQuery());
  const qc = useQueryClient();
  const cancel = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("cancel_booking", { _booking_id: id });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Booking cancelled — seats released.");
      qc.invalidateQueries({ queryKey: ["bookings"] });
      qc.invalidateQueries({ queryKey: ["events"] });
    },
    onError: (e) => toast.error(friendlyError(e)),
  });

  const confirmed = bookings.filter((b) => b.status === "confirmed");
  const past = bookings.filter((b) => b.event && hasStarted(b.event));
  const upcoming = bookings.filter((b) => b.event && !hasStarted(b.event));
  const spent = confirmed.reduce((s, b) => s + Number(b.total_price), 0);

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
          <Button asChild className="mt-5 rounded-full bg-stage text-primary-foreground"><Link to="/">Find a show</Link></Button>
        </div>
      ) : (
        <>
        <h2 className="mt-10 font-display text-2xl font-bold">Upcoming</h2>
        {upcoming.length === 0 && <p className="mt-3 text-sm text-muted-foreground">No upcoming tickets.</p>}
        <ul className="mt-5 space-y-5">
          {upcoming.map((b, i) => {
            const ev = b.event;
            if (!ev) return null;
            const d = new Date(ev.starts_at);
            const can = canCancel(b, ev, b.user_id);
            const cancelled = b.status === "cancelled";
            return (
              <li key={b.id} className={`animate-rise relative grid overflow-hidden rounded-3xl border border-border bg-card sm:grid-cols-[200px_minmax(0,1fr)_auto] ${cancelled ? "opacity-60" : ""}`} style={{ animationDelay: `${i * 50}ms` }}>
                <img src={eventImage(ev)} alt="" loading="lazy" className={`h-40 w-full object-cover sm:h-full ${cancelled ? "grayscale" : ""}`} />
                <div className="min-w-0 p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${cancelled ? "bg-muted text-muted-foreground" : "bg-success/15 text-success"}`}>{b.status}</span>
                    <span className="text-xs text-muted-foreground">#{b.id.slice(0, 8).toUpperCase()}</span>
                  </div>
                  <h2 className="mt-2 truncate font-display text-xl font-semibold">
                    <Link to="/events/$eventId" params={{ eventId: ev.id }} className="hover:text-primary">{ev.name}</Link>
                  </h2>
                  <p className="mt-1 flex items-center gap-1.5 truncate text-sm text-muted-foreground"><MapPin className="size-3.5 shrink-0" />{ev.venue}, {ev.city}</p>
                  <p className="mt-1 text-sm">{format(d, "EEE d MMM yyyy · h:mm a")}</p>
                  <p className="mt-1 text-xs text-muted-foreground">Booked {format(new Date(b.booked_at), "d MMM, h:mm a")}</p>
                </div>
                <div className="flex items-center justify-between gap-4 border-t border-dashed border-border p-5 sm:flex-col sm:items-end sm:justify-center sm:border-l sm:border-t-0">
                  <div className="sm:text-right">
                    <p className="text-xs text-muted-foreground">{b.tickets} × {formatINR(Number(b.unit_price))}</p>
                    <p className="font-display text-2xl font-bold">{formatINR(Number(b.total_price))}</p>
                  </div>
                  {can.ok ? (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="outline" size="sm" className="rounded-full"><TicketX className="size-4" /> Cancel</Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Cancel this booking?</AlertDialogTitle>
                          <AlertDialogDescription>Your {b.tickets} ticket{b.tickets > 1 ? "s" : ""} for {ev.name} will be released. This can't be undone.</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Keep tickets</AlertDialogCancel>
                          <AlertDialogAction onClick={() => cancel.mutate(b.id)} className="bg-destructive text-destructive-foreground">Cancel booking</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  ) : (
                    <span className="text-xs text-muted-foreground">{can.reason}</span>
                  )}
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
                  <li key={b.id} className="grid grid-cols-[88px_minmax(0,1fr)] overflow-hidden rounded-2xl border border-border bg-card">
                    <img src={eventImage(ev)} alt="" loading="lazy" className="h-full w-full object-cover grayscale" />
                    <div className="min-w-0 p-4">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${attended ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"}`}>
                        {attended ? <CheckCircle2 className="size-3" /> : <XCircle className="size-3" />}
                        {attended ? "Attended" : "Cancelled · not attended"}
                      </span>
                      <h3 className="mt-2 truncate font-display text-lg font-semibold">
                        <Link to="/events/$eventId" params={{ eventId: ev.id }} className="hover:text-primary">{ev.name}</Link>
                      </h3>
                      <p className="truncate text-xs text-muted-foreground">{ev.venue}, {ev.city} · {format(new Date(ev.starts_at), "d MMM yyyy, h:mm a")}</p>
                      <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-dashed border-border pt-3 text-xs">
                        <div><dt className="text-muted-foreground">Booking</dt><dd className="font-mono font-semibold">#{b.id.slice(0, 8).toUpperCase()}</dd></div>
                        <div><dt className="text-muted-foreground">Tickets</dt><dd className="font-semibold">{b.tickets} × {formatINR(Number(b.unit_price))}</dd></div>
                        <div><dt className="text-muted-foreground">Total</dt><dd className="font-semibold">{formatINR(Number(b.total_price))}</dd></div>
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
