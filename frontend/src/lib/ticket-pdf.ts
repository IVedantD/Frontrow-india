import { format } from "date-fns";
import { isOnlineEvent } from "@/lib/events";

type TicketInput = {
  bookingId: string;
  holder: string;
  tickets: number;
  unitPrice: number;
  total: number;
  event: { name: string; event_code: string; venue: string; city: string; starts_at: string };
};

const inr = (n: number) => "Rs. " + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });

/** Builds an e-ticket PDF in the browser and downloads it. */
export async function downloadTicket(t: TicketInput) {
  const [{ jsPDF }, QR] = await Promise.all([import("jspdf"), import("qrcode")]);
  const ref = t.bookingId.slice(0, 8).toUpperCase();
  const qr = await QR.toDataURL(`FRONTROW|${t.bookingId}|${t.event.event_code}|${t.tickets}`, {
    margin: 1,
    width: 300,
  });
  const doc = new jsPDF({ unit: "mm", format: [210, 100], orientation: "landscape" });
  const W = 210,
    H = 100;
  doc.setFillColor(12, 10, 18);
  doc.rect(0, 0, W, H, "F");
  doc.setFillColor(236, 72, 153);
  doc.rect(0, 0, W, 4, "F");
  doc.setFillColor(245, 158, 11);
  doc.rect(W / 2, 0, W / 2, 4, "F");
  doc.setTextColor(236, 72, 153);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("FRONTROW  ·  E-TICKET", 12, 15);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text(doc.splitTextToSize(t.event.name, 130), 12, 26);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(190, 190, 200);
  doc.text(`${t.event.venue}, ${t.event.city}`, 12, 42);
  doc.text(format(new Date(t.event.starts_at), "EEEE, d MMMM yyyy · h:mm a"), 12, 48);
  const row = (label: string, value: string, x: number) => {
    doc.setFontSize(8);
    doc.setTextColor(140, 140, 155);
    doc.text(label, x, 64);
    doc.setFontSize(11);
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.text(value, x, 70);
    doc.setFont("helvetica", "normal");
  };
  row("TICKET HOLDER", t.holder.slice(0, 24), 12);
  row("BOOKING", `#${ref}`, 62);
  row("EVENT CODE", t.event.event_code, 96);
  doc.setFontSize(8);
  doc.setTextColor(140, 140, 155);
  doc.text("TICKETS", 12, 80);
  doc.text("TOTAL PAID", 62, 80);
  doc.setFontSize(11);
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.text(`${t.tickets} x ${inr(t.unitPrice)}`, 12, 86);
  doc.text(inr(t.total), 62, 86);
  doc.setDrawColor(80, 80, 95);
  doc.setLineDashPattern([1.5, 1.5], 0);
  doc.line(150, 8, 150, H - 8);
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(158, 22, 44, 44, 2, 2, "F");
  doc.addImage(qr, "PNG", 160, 24, 40, 40);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(160, 160, 175);
  doc.text(
    isOnlineEvent(t.event) ? "Scan this QR to join live stream" : "Show this QR at the entry gate",
    180,
    74,
    { align: "center" },
  );
  doc.text(`#${ref}`, 180, 80, { align: "center" });
  doc.save(`frontrow-ticket-${ref}.pdf`);
}
