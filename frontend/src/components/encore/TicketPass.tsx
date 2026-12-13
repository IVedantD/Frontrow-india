import { useEffect, useState } from "react";
import { format } from "date-fns";
import { QrCode } from "lucide-react";
import { formatINR, isOnlineEvent } from "@/lib/events";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Pass = {
  id: string;
  tickets: number;
  total_price: number | string;
  event: { name: string; venue: string; city: string; starts_at: string; event_code: string };
};

/** In-browser scannable pass; same QR payload as the PDF e-ticket. */
export function TicketPass({ booking }: { booking: Pass }) {
  const [open, setOpen] = useState(false);
  const [qr, setQr] = useState<string | null>(null);
  useEffect(() => {
    if (!open || qr) return;
    let cancelled = false;
    import("qrcode").then((QR) =>
      QR.toDataURL(`FRONTROW|${booking.id}|${booking.event.event_code}|${booking.tickets}`, {
        margin: 1,
        width: 360,
      }).then((url) => {
        if (!cancelled) setQr(url);
      }),
    );
    return () => {
      cancelled = true;
    };
  }, [open, qr, booking]);
  const ref = booking.id.slice(0, 8).toUpperCase();
  return (
    <>
      <Button size="sm" variant="outline" className="rounded-full" onClick={() => setOpen(true)}>
        <QrCode className="size-4" /> Pass
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="overflow-hidden p-0 sm:max-w-sm">
          <div className="bg-stage p-5 text-primary-foreground">
            <DialogHeader>
              <DialogTitle className="font-display text-xl">{booking.event.name}</DialogTitle>
              <DialogDescription className="text-primary-foreground/85">
                {booking.event.venue}, {booking.event.city}
              </DialogDescription>
            </DialogHeader>
          </div>
          <div className="px-6 pb-6 text-center">
            <div className="mx-auto mt-2 grid size-56 place-items-center rounded-2xl bg-foreground p-3">
              {qr ? (
                <img src={qr} alt={`QR code for booking ${ref}`} className="size-full" />
              ) : (
                <span className="text-sm text-background">Loading…</span>
              )}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              {isOnlineEvent(booking.event)
                ? "Scan this QR to join live stream"
                : "Show this at the entry gate"}
            </p>
            <dl className="mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-dashed border-border p-3 text-left text-xs">
              <div>
                <dt className="text-muted-foreground">Booking</dt>
                <dd className="font-mono font-semibold">#{ref}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Admits</dt>
                <dd className="font-semibold">{booking.tickets}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Paid</dt>
                <dd className="font-semibold">{formatINR(Number(booking.total_price))}</dd>
              </div>
              <div className="col-span-3">
                <dt className="text-muted-foreground">When</dt>
                <dd className="font-semibold">
                  {format(new Date(booking.event.starts_at), "EEE d MMM yyyy · h:mm a")}
                </dd>
              </div>
            </dl>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
