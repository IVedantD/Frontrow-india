import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { toast } from "sonner";
import {
  Armchair,
  CalendarDays,
  Download,
  List,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  Star,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { apiRequest } from "@/api/client";
import type { EventAttendeeBooking } from "@/api/types";
import { useAuth } from "@/hooks/use-auth";
import { hasStarted, validateSeatsToAdd } from "@/lib/booking-rules";
import {
  allEventsQuery,
  CATEGORIES,
  eventImage,
  formatINR,
  friendlyError,
  type EventRow,
} from "@/lib/events";
import { AdminAnalytics } from "@/components/encore/AdminAnalytics";
import { CalendarView } from "@/components/encore/CalendarView";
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

export function AdminPage() {
  const { isAdmin, ready } = useAuth();
  const { data: events = [] } = useQuery({ ...allEventsQuery(), enabled: isAdmin });
  const qc = useQueryClient();
  const [editing, setEditing] = useState<EventRow | "new" | null>(null);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [view, setView] = useState<"list" | "calendar">("list");
  const refresh = () => qc.invalidateQueries({ queryKey: ["events"] });

  const save = useMutation({
    mutationFn: async (v: EventInput) => {
      const payload = { ...v, image_url: v.image_url || null };
      if (editing && editing !== "new") {
        return apiRequest<EventRow>(`/api/events/${encodeURIComponent(editing.id)}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      }
      return apiRequest<EventRow>("/api/events", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },
    onSuccess: () => {
      toast.success(editing === "new" ? "Event created" : "Event updated");
      setEditing(null);
      refresh();
    },
    onError: (e) => toast.error(friendlyError(e)),
  });

  const del = useMutation({
    mutationFn: (id: string) =>
      apiRequest<void>(`/api/events/${encodeURIComponent(id)}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Event deleted");
      refresh();
    },
    onError: (e) => toast.error(friendlyError(e)),
  });

  const toggleFeatured = useMutation({
    mutationFn: (ev: EventRow) =>
      apiRequest<EventRow>(`/api/events/${encodeURIComponent(ev.id)}`, {
        method: "PUT",
        body: JSON.stringify({ is_featured: !ev.is_featured }),
      }),
    onSuccess: (ev) => {
      toast.success(ev.is_featured ? "Pinned to Hero Spotlight" : "Removed from Hero Spotlight");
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
  const list = events.filter((e) => {
    if (cat && e.category !== cat) return false;
    if (fromDate && new Date(e.starts_at) < new Date(fromDate)) return false;
    if (toDate && new Date(e.starts_at) > new Date(`${toDate}T23:59:59.999`)) return false;
    if (term && ![e.name, e.venue, e.city, e.event_code].some((v) => v.toLowerCase().includes(term))) {
      return false;
    }
    return true;
  });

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

      <div className="mt-8 flex flex-col gap-3 lg:flex-row lg:items-center">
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
        <div className="flex flex-wrap items-center gap-2">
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
          <Input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            aria-label="From date"
            title="From date"
            className="h-9 w-auto rounded-full text-sm"
          />
          <Input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            aria-label="To date"
            title="To date"
            className="h-9 w-auto rounded-full text-sm"
          />
          {(q || cat || fromDate || toDate) && (
            <Button
              variant="ghost"
              size="sm"
              className="rounded-full"
              onClick={() => {
                setQ("");
                setCat("");
                setFromDate("");
                setToDate("");
              }}
            >
              <X className="size-4" /> Clear
            </Button>
          )}
          <div className="flex rounded-full border border-border bg-card p-1" role="group" aria-label="Admin view mode">
            <button
              type="button"
              aria-pressed={view === "list"}
              onClick={() => setView("list")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${view === "list" ? "bg-secondary text-foreground" : "text-muted-foreground"}`}
            >
              <List className="size-3.5" /> List
            </button>
            <button
              type="button"
              aria-pressed={view === "calendar"}
              onClick={() => setView("calendar")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${view === "calendar" ? "bg-secondary text-foreground" : "text-muted-foreground"}`}
            >
              <CalendarDays className="size-3.5" /> Calendar
            </button>
          </div>
        </div>
      </div>

      {view === "calendar" ? (
        <CalendarView events={list} />
      ) : (
        <div className="mt-4 overflow-hidden rounded-3xl border border-border bg-card">
          <ul className="divide-y divide-border">
            {list.length === 0 ? (
              <li className="p-8 text-center text-sm text-muted-foreground">
                No events match that filter.
              </li>
            ) : (
              list.map((ev) => (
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
                    <p className="truncate font-semibold">
                      {ev.name}
                      {ev.is_featured && (
                        <span className="ml-2 rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent">
                          Spotlight
                        </span>
                      )}
                    </p>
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
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={ev.is_featured ? `Remove ${ev.name} from Spotlight` : `Feature ${ev.name} in Spotlight`}
                      title={ev.is_featured ? "Remove from Hero Spotlight" : "Show in Hero Spotlight"}
                      disabled={toggleFeatured.isPending}
                      onClick={() => toggleFeatured.mutate(ev)}
                    >
                      <Star className={`size-4 ${ev.is_featured ? "fill-accent text-accent" : "text-muted-foreground"}`} />
                    </Button>
                    <EventAttendees event={ev} />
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
              ))
            )}
          </ul>
        </div>
      )}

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
    </main>
  );
}

function EventAttendees({ event }: { event: EventRow }) {
  const [open, setOpen] = useState(false);
  const { data: rows = [], isLoading } = useQuery({
    queryKey: ["events", "attendees", event.id],
    queryFn: () =>
      apiRequest<EventAttendeeBooking[]>(`/api/events/${encodeURIComponent(event.id)}/bookings`),
    enabled: open,
  });

  function downloadCsv() {
    const header = ["Booking ID", "Name", "Email", "Tickets", "Total (INR)", "Discount %", "Status", "Booked At"];
    const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const lines = [
      header.join(","),
      ...rows.map((r) =>
        [
          r.id.slice(0, 8).toUpperCase(),
          r.user_name,
          r.user_email,
          r.tickets,
          r.total_price,
          r.discount_percent,
          r.status,
          r.booked_at,
        ]
          .map(escape)
          .join(","),
      ),
    ];
    const blob = new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${event.event_code}-attendees.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`View attendees for ${event.name}`}
        onClick={() => setOpen(true)}
      >
        <Users className="size-4 text-primary" />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Attendees · {event.name}</DialogTitle>
          </DialogHeader>
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              {rows.length} booking{rows.length === 1 ? "" : "s"}
            </p>
            <Button
              size="sm"
              variant="outline"
              className="rounded-full"
              disabled={rows.length === 0}
              onClick={downloadCsv}
            >
              <Download className="size-4" /> Export CSV
            </Button>
          </div>
          {isLoading ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Loading attendees…</p>
          ) : rows.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
              No bookings for this event yet.
            </p>
          ) : (
            <ul className="divide-y divide-border rounded-2xl border border-border">
              {rows.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-semibold">{r.user_name}</p>
                    <p className="truncate text-xs text-muted-foreground">{r.user_email}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">
                      {r.tickets} ticket{r.tickets > 1 ? "s" : ""} · {formatINR(Number(r.total_price))}
                    </p>
                    <p
                      className={`text-xs uppercase ${r.status === "cancelled" ? "text-destructive" : "text-success"}`}
                    >
                      {r.status}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function AddSeats({ event, onDone }: { event: EventRow; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [seats, setSeats] = useState("50");
  const mut = useMutation({
    mutationFn: async () => {
      const n = Number(seats);
      const v = validateSeatsToAdd(n);
      if (!v.ok) throw new Error(v.reason);
      return apiRequest<EventRow>(`/api/events/${encodeURIComponent(event.id)}/add-seats`, {
        method: "POST",
        body: JSON.stringify({ seats: n }),
      });
    },
    onSuccess: () => {
      toast.success(`Added ${seats} seats`);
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
            <DialogTitle className="font-display text-xl">Add seats · {event.name}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">Currently {event.seats_available} seats available.</p>
          <Input
            type="number"
            min={1}
            value={seats}
            onChange={(e) => setSeats(e.target.value)}
            aria-label="Seats to add"
          />
          <Button
            disabled={mut.isPending}
            onClick={() => mut.mutate()}
            className="rounded-full bg-stage text-primary-foreground"
          >
            {mut.isPending ? "Adding…" : "Add seats"}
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

