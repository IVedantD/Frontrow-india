import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Minus, Plus, Ticket } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { totalPrice, validateTickets } from "@/lib/booking-rules";
import { formatINR, friendlyError, type EventRow } from "@/lib/events";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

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
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const max = Math.min(event.seats_available, 10);
  const check = validateTickets(tickets, event.seats_available);
  const price = Number(event.ticket_price);

  const book = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("book_event", { _event_id: event.id, _tickets: tickets });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast.success(`You're in! ${tickets} ticket${tickets > 1 ? "s" : ""} for ${event.name}`);
      setOpen(false);
      setTickets(1);
      qc.invalidateQueries({ queryKey: ["events"] });
      qc.invalidateQueries({ queryKey: ["bookings"] });
    },
    onError: (e) => toast.error(friendlyError(e)),
  });

  function onClick() {
    if (!user) {
      navigate({ to: "/auth" });
      return;
    }
    setOpen(true);
  }

  return (
    <>
      <Button
        onClick={onClick}
        disabled={!!disabledReason}
        size={size}
        className="rounded-full bg-stage px-5 font-semibold text-primary-foreground shadow-glow disabled:bg-none disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none"
      >
        {disabledReason ?? "Book"}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="overflow-hidden border-border p-0 sm:max-w-md">
          <div className="bg-stage p-6 text-primary-foreground">
            <DialogHeader>
              <DialogTitle className="font-display text-2xl">{event.name}</DialogTitle>
              <DialogDescription className="text-primary-foreground/85">
                {event.venue}, {event.city} · {format(new Date(event.starts_at), "EEE d MMM, h:mm a")}
              </DialogDescription>
            </DialogHeader>
          </div>
          <div className="relative px-6 pb-6 pt-8">
            <div className="absolute inset-x-0 top-0 flex -translate-y-1/2 justify-between">
              <span className="-ml-3 size-6 rounded-full bg-background" />
              <span className="mx-4 flex-1 self-center border-t-2 border-dashed border-border" />
              <span className="-mr-3 size-6 rounded-full bg-background" />
            </div>
            <p className="text-sm text-muted-foreground">How many tickets?</p>
            <div className="mt-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Button variant="outline" size="icon" className="rounded-full" aria-label="Fewer tickets" onClick={() => setTickets((t) => Math.max(1, t - 1))} disabled={tickets <= 1}>
                  <Minus className="size-4" />
                </Button>
                <span className="w-10 text-center font-display text-3xl font-bold" aria-live="polite">{tickets}</span>
                <Button variant="outline" size="icon" className="rounded-full" aria-label="More tickets" onClick={() => setTickets((t) => Math.min(max, t + 1))} disabled={tickets >= max}>
                  <Plus className="size-4" />
                </Button>
              </div>
              <span className="text-xs text-muted-foreground">{event.seats_available} seats left</span>
            </div>
            <div className="mt-6 space-y-2 rounded-2xl bg-muted p-4 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <span>{formatINR(price)} × {tickets}</span>
                <span>{formatINR(totalPrice(price, tickets))}</span>
              </div>
              <div className="flex justify-between font-display text-lg font-bold">
                <span>Total</span>
                <span>{formatINR(totalPrice(price, tickets))}</span>
              </div>
            </div>
            {!check.ok && <p className="mt-3 text-sm text-destructive">{check.reason}</p>}
            <Button
              className="mt-5 h-12 w-full rounded-full bg-stage text-base font-semibold text-primary-foreground shadow-glow"
              disabled={!check.ok || book.isPending}
              onClick={() => book.mutate()}
            >
              <Ticket className="size-4" /> {book.isPending ? "Booking…" : `Confirm ${tickets} ticket${tickets > 1 ? "s" : ""}`}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
