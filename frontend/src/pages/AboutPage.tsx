import { Link } from "react-router-dom";
import { ShieldCheck, Ticket, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

export function AboutPage() {
  const pillars = [
    {
      icon: Zap,
      title: "Instant, atomic booking",
      desc: "Every seat reservation runs inside an atomic database transaction so no seat is ever oversold.",
    },
    {
      icon: Ticket,
      title: "Digital passes & PDFs",
      desc: "Download crisp QR-coded PDF tickets or pull up your pass directly at the gate.",
    },
    {
      icon: ShieldCheck,
      title: "Fair cancellation",
      desc: "Cancel any upcoming booking before showtime and seats are immediately released back.",
    },
  ];

  return (
    <main className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">About FrontRow</p>
      <h1 className="mt-3 font-display text-4xl font-extrabold sm:text-6xl">
        Where India comes <span className="text-stage">alive</span> through events.
      </h1>
      <p className="mt-6 max-w-2xl text-lg text-muted-foreground">
        FrontRow is a full-stack Event Ticket Booking System built for the Incubyte TDD Kata — designed
        for concerts, cricket, theatre, comedy, conferences, and festivals across India.
      </p>
      <div className="mt-12 grid gap-6 sm:grid-cols-3">
        {pillars.map((p) => (
          <div key={p.title} className="rounded-3xl border border-border bg-card p-6">
            <span className="grid size-11 place-items-center rounded-2xl bg-stage text-primary-foreground shadow-glow">
              <p.icon className="size-5" />
            </span>
            <h2 className="mt-5 font-display text-lg font-bold">{p.title}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{p.desc}</p>
          </div>
        ))}
      </div>
      <Button asChild className="mt-10 rounded-full bg-stage text-primary-foreground shadow-glow">
        <Link to="/">Browse upcoming events</Link>
      </Button>
    </main>
  );
}

