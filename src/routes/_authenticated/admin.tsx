import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { format } from "date-fns";
import { toast } from "sonner";
import { Pencil, Plus, Trash2, Armchair, ShieldAlert, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { hasStarted, validateSeatsToAdd } from "@/lib/booking-rules";
import { AdminAnalytics } from "@/components/encore/AdminAnalytics";
import {
  CATEGORIES,
  allEventsQuery,
  eventImage,
  formatINR,
  friendlyError,
  type EventRow,
} from "@/lib/events";
import { EventForm, type EventInput } from "@/components/encore/EventForm";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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

export const Route = createFileRoute("/_authenticated/admin")({
  loader: ({ context }) => context.queryClient.ensureQueryData(allEventsQuery()),
  head: () => ({
    meta: [
      { title: "Admin — Encore" },
      { name: "description", content: "Manage events, seats and listings." },
      { property: "og:title", content: "Admin — Encore" },
      { property: "og:description", content: "Manage events, seats and listings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminPage,
  errorComponent: ({ error }) => (
    <div className="p-10 text-center text-destructive">
      {error instanceof Error ? error.message : "Error"}
    </div>
  ),
  notFoundComponent: () => <div className="p-10 text-center">Not found</div>,
});

function AdminPage() {
  const { isAdmin, ready } = useAuth();
  const { data: events } = useSuspenseQuery(allEventsQuery());
  const qc = useQueryClient();
  const [editing, setEditing] = useState<EventRow | "new" | null>(null);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const refresh = () => qc.invalidateQueries({ queryKey: ["events"] });

  const save = useMutation({
    mutationFn: async (v: EventInput) => {
      const row = { ...v, image_url: v.image_url || null };
      const { error } =
        editing && editing !== "new"
          ? await supabase
              .from("events")
              .update({ ...row, updated_at: new Date().toISOString() })
              .eq("id", editing.id)
          : await supabase.from("events").insert(row);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(editing === "new" ? "Event created" : "Event updated");
      setEditing(null);
      refresh();
    },
    onError: (e) => toast.error(friendlyError(e)),
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("events").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Event deleted");
      refresh();
    },
    onError: (e) => toast.error(friendlyError(e)),
  });

  if (ready && !isAdmin) {
    return (
      <main className="mx-auto max-w-md py-24 text-center">
        <ShieldAlert className="mx-auto size-10 text-destructive" />
        <p className="mt-4 font-display text-2xl">Admins only</p>
        <Link to="/" className="mt-4 inline-block text-primary">
          Back to events
        </Link>
      </main>
    );
  }

  const totalSeats = events.reduce((s, e) => s + e.seats_available, 0);
  const upcoming = events.filter((e) => !hasStarted(e)).length;
  const term = q.trim().toLowerCase();
  const list = events.filter(
    (e) =>
      (!cat || e.category === cat) &&
      (!term ||
        [e.name, e.venue, e.city, e.event_code].some((v) => v.toLowerCase().includes(term))),
  );

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
            Control room
          </p>
          <h1 className="mt-2 font-display text-4xl font-bold">Manage events</h1>
        </div>
        <Button
          onClick={() => setEditing("new")}
          className="rounded-full bg-stage font-semibold text-primary-foreground shadow-glow"
        >
          <Plus className="size-4" /> New event
        </Button>
      </div>
      <div className="mt-6 grid grid-cols-3 gap-3">
        <Stat label="Events" value={events.length} />
        <Stat label="Upcoming" value={upcoming} />
        <Stat label="Open seats" value={totalSeats.toLocaleString("en-IN")} />
      </div>

      <AdminAnalytics events={events} />

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, venue, city or code"
            aria-label="Search events"
            className="rounded-full pl-9"
          />
        </label>
        <select
          value={cat}
          onChange={(e) => setCat(e.target.value)}
          aria-label="Filter by category"
          className="h-9 rounded-full border border-border bg-card px-4 text-sm capitalize outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
        >
          <option value="" className="bg-card">
            All categories
          </option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c} className="bg-card">
              {c}
            </option>
          ))}
        </select>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        {list.length} of {events.length} events
      </p>

      <div className="mt-3 overflow-hidden rounded-3xl border border-border bg-card">
        <ul className="divide-y divide-border">
          {list.map((ev) => (
            <li
              key={ev.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 p-4 sm:grid-cols-[64px_minmax(0,1fr)_120px_100px_auto]"
            >
              <img
                src={eventImage(ev)}
                alt=""
                loading="lazy"
                className="hidden size-16 rounded-xl object-cover sm:block"
              />
              <div className="min-w-0">
                <p className="truncate font-semibold">{ev.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  <span className="font-mono text-accent">{ev.event_code}</span> · {ev.venue} ·{" "}
                  {format(new Date(ev.starts_at), "d MMM yyyy, h:mm a")}
                  {hasStarted(ev) && <span className="ml-1 text-destructive">· past</span>}
                </p>
              </div>
              <p className="hidden text-sm sm:block">{formatINR(Number(ev.ticket_price))}</p>
              <p
                className={`hidden text-sm sm:block ${ev.seats_available === 0 ? "text-destructive" : ""}`}
              >
                {ev.seats_available} seats
              </p>
              <div className="flex shrink-0 gap-1">
                <AddSeats event={ev} onDone={refresh} />
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Edit ${ev.name}`}
                  onClick={() => setEditing(ev)}
                >
                  <Pencil className="size-4" />
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="ghost" size="icon" aria-label={`Delete ${ev.name}`}>
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete {ev.name}?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This removes the event and all of its bookings.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Keep</AlertDialogCancel>
                      <AlertDialogAction
                        className="bg-destructive text-destructive-foreground"
                        onClick={() => del.mutate(ev.id)}
                      >
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">
              {editing === "new" ? "New event" : "Edit event"}
            </DialogTitle>
          </DialogHeader>
          {editing !== null && (
            <EventForm
              key={editing === "new" ? "new" : editing.id}
              {...(editing !== "new" ? { initial: editing } : {})}
              busy={save.isPending}
              onSubmit={(v) => save.mutate(v)}
            />
          )}
        </DialogContent>
      </Dialog>
      <Messages />
    </main>
  );
}

function AddSeats({ event, onDone }: { event: EventRow; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [seats, setSeats] = useState(50);
  const check = validateSeatsToAdd(seats);
  const m = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("add_seats", { _event_id: event.id, _seats: seats });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(`Added ${seats} seats to ${event.name}`);
      setOpen(false);
      onDone();
    },
    onError: (e) => toast.error(friendlyError(e)),
  });
  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Add seats to ${event.name}`}
        onClick={() => setOpen(true)}
      >
        <Armchair className="size-4 text-accent" />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Add seats · {event.name}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Currently {event.seats_available} available.
          </p>
          <Input
            type="number"
            min={1}
            step={1}
            value={seats}
            onChange={(e) => setSeats(Number(e.target.value))}
            aria-label="Seats to add"
          />
          {!check.ok && <p className="text-sm text-destructive">{check.reason}</p>}
          <Button
            disabled={!check.ok || m.isPending}
            onClick={() => m.mutate()}
            className="rounded-full bg-stage text-primary-foreground"
          >
            Add seats
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <p className="text-xs uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold">{value}</p>
    </div>
  );
}

function Messages() {
  const { data = [] } = useQuery({
    queryKey: ["contact_submissions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contact_submissions")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw new Error(error.message);
      return data;
    },
  });
  return (
    <section className="mt-14">
      <h2 className="font-display text-2xl font-bold">Contact messages</h2>
      {data.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">No messages yet.</p>
      ) : (
        <ul className="mt-4 grid gap-3">
          {data.map((m) => (
            <li key={m.id} className="rounded-2xl border border-border bg-card p-4">
              <p className="text-sm font-semibold">
                {m.name}{" "}
                <span className="font-normal text-muted-foreground">
                  · {m.email} · {format(new Date(m.created_at), "d MMM, h:mm a")}
                </span>
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{m.message}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
