import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BadgePercent, ShieldCheck, Sparkles, Ticket } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { myBookingsQuery } from "@/lib/events";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function OfferDialog({
  eventId,
  eventName,
  available,
}: {
  eventId: string;
  eventName: string;
  available: boolean;
}) {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();
  const { data: bookings } = useQuery({ ...myBookingsQuery(), enabled: !!user });
  const eligible = available && (!user || bookings?.length === 0);
  const storageKey = `frontrow-offer-${eventId}`;

  useEffect(() => {
    setOpen(false);
    if (!eligible) return;
    try {
      if (sessionStorage.getItem(storageKey)) return;
    } catch {
      // Storage can be unavailable in privacy-restricted browsers; the popup still works.
    }
    const timer = window.setTimeout(() => {
      if (!document.querySelector('[role="dialog"]')) setOpen(true);
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [eligible, eventId, storageKey]);

  function dismiss() {
    setOpen(false);
    try {
      sessionStorage.setItem(storageKey, "seen");
    } catch {
      // Dismissal still works for this page when storage is unavailable.
    }
  }

  function viewTickets() {
    dismiss();
    document.getElementById("ticket-panel")?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }

  return (
    <Dialog open={open} onOpenChange={(value) => (value ? setOpen(true) : dismiss())}>
      <DialogContent className="overflow-hidden rounded-3xl border-primary/25 p-0 sm:max-w-md">
        <div className="bg-stage p-6 text-primary-foreground">
          <span className="grid size-11 place-items-center rounded-2xl bg-background/15">
            <Sparkles className="size-5" />
          </span>
          <DialogHeader className="mt-5">
            <p className="text-xs font-semibold uppercase tracking-[0.22em]">First-booking offer</p>
            <DialogTitle className="font-display text-3xl leading-tight">
              Get 10% off your first booking.
            </DialogTitle>
            <DialogDescription className="pt-2 text-primary-foreground/85">
              Book {eventName} and your discount is applied automatically—no promo code needed.
            </DialogDescription>
          </DialogHeader>
        </div>
        <div className="px-6 pb-6">
          <ul className="space-y-3 py-5 text-sm">
            <li className="flex items-center gap-3">
              <BadgePercent className="size-4 shrink-0 text-accent" /> 10% off your first successful
              booking
            </li>
            <li className="flex items-center gap-3">
              <Ticket className="size-4 shrink-0 text-accent" /> Instant e-ticket and QR pass
            </li>
            <li className="flex items-center gap-3">
              <ShieldCheck className="size-4 shrink-0 text-accent" /> Free cancellation before
              showtime
            </li>
          </ul>
          <Button
            className="h-11 w-full rounded-full bg-stage font-semibold text-primary-foreground shadow-glow"
            onClick={viewTickets}
          >
            Book with 10% off <ArrowRight />
          </Button>
          <Button variant="ghost" className="mt-2 w-full rounded-full" onClick={dismiss}>
            Keep exploring
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

