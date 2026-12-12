import { createFileRoute, Link } from "@tanstack/react-router";
import { Ticket, ShieldCheck, Zap, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — Encore" },
      { name: "description", content: "Encore is where India comes alive through live events." },
      { property: "og:title", content: "About — Encore" },
      { property: "og:description", content: "Where India comes alive through live events." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: About,
});

function About() {
  const items = [
    {
      icon: Zap,
      t: "Booked in seconds",
      d: "Pick seats, confirm, done. No queues, no refresh panic.",
    },
    {
      icon: ShieldCheck,
      t: "Fair seat counts",
      d: "Every booking is checked live, so a seat is never sold twice.",
    },
    {
      icon: MapPin,
      t: "Across India",
      d: "From Mumbai stand-up to Kolkata classics and Goa festivals.",
    },
    {
      icon: Ticket,
      t: "Easy changes",
      d: "Add seats or cancel from My Bookings any time before the show.",
    },
  ];
  return (
    <main className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">About Encore</p>
      <h1 className="mt-3 font-display text-4xl font-extrabold leading-tight sm:text-6xl">
        Where India comes <span className="text-stage">alive.</span>
      </h1>
      <p className="mt-6 max-w-2xl text-lg text-muted-foreground">
        Encore brings concerts, cricket, theatre, comedy, conferences and festivals into one
        stage-lit place. We built it for the moment you hear about a show and want to be there — so
        finding it and booking it should take seconds, not minutes.
      </p>
      <div className="mt-12 grid gap-4 sm:grid-cols-2">
        {items.map(({ icon: I, t, d }, i) => (
          <div
            key={t}
            className="animate-rise rounded-3xl border border-border bg-card p-6"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <I className="size-6 text-accent" />
            <p className="mt-4 font-display text-lg font-semibold">{t}</p>
            <p className="mt-1 text-sm text-muted-foreground">{d}</p>
          </div>
        ))}
      </div>
      <div className="mt-12 flex flex-wrap gap-3">
        <Button
          asChild
          className="rounded-full bg-stage font-semibold text-primary-foreground shadow-glow"
        >
          <Link to="/">Explore events</Link>
        </Button>
        <Button asChild variant="outline" className="rounded-full">
          <Link to="/contact">Contact us</Link>
        </Button>
      </div>
    </main>
  );
}
