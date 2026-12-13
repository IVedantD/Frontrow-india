import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Mail, Phone, Ticket } from "lucide-react";
import { CATEGORIES, CITIES } from "@/lib/events";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function SiteFooter() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  function onSubscribe(e: FormEvent) {
    e.preventDefault();
    if (!email.trim()) {
      toast.error("Please enter your email address");
      return;
    }
    toast.success(`Subscribed${name.trim() ? `, ${name.trim()}` : ""}! Weekly event drops are on the way.`);
    setName("");
    setEmail("");
  }

  const heading = "text-sm font-semibold uppercase tracking-[0.18em] text-foreground";
  const link = "text-sm capitalize text-muted-foreground transition-colors hover:text-foreground";

  return (
    <footer className="border-t border-border bg-card/50">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        {/* Top brand + social row */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link to="/" className="inline-flex items-center gap-2">
              <span className="grid size-9 place-items-center rounded-lg bg-stage shadow-glow">
                <Ticket className="size-4 text-primary-foreground" />
              </span>
              <span className="font-display text-xl font-bold">
                frontrow<span className="text-primary">.</span>
              </span>
            </Link>
            <p className="mt-2 text-sm text-muted-foreground">
              India&apos;s Live Event Hub — Discover, Book &amp; Celebrate!
            </p>
          </div>
          <div className="flex items-center gap-3">
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
              className="grid size-9 place-items-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground"
            >
              <svg viewBox="0 0 24 24" className="size-4 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
              </svg>
            </a>
            <a
              href="https://youtube.com"
              target="_blank"
              rel="noreferrer"
              aria-label="YouTube"
              className="grid size-9 place-items-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground"
            >
              <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden>
                <path d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.38.55A3.02 3.02 0 0 0 .5 6.19 31.6 31.6 0 0 0 0 12a31.6 31.6 0 0 0 .5 5.81 3.02 3.02 0 0 0 2.12 2.14c1.88.55 9.38.55 9.38.55s7.5 0 9.38-.55a3.02 3.02 0 0 0 2.12-2.14A31.6 31.6 0 0 0 24 12a31.6 31.6 0 0 0-.5-5.81ZM9.75 15.02V8.98L15.5 12l-5.75 3.02Z" />
              </svg>
            </a>
            <a
              href="https://x.com"
              target="_blank"
              rel="noreferrer"
              aria-label="X"
              className="grid size-9 place-items-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground"
            >
              <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden>
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            </a>
            <a
              href="https://facebook.com"
              target="_blank"
              rel="noreferrer"
              aria-label="Facebook"
              className="grid size-9 place-items-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground"
            >
              <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden>
                <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12Z" />
              </svg>
            </a>
          </div>
        </div>

        {/* Contact info + Newsletter subscribe */}
        <div className="mt-8 grid gap-6 border-y border-border py-8 lg:grid-cols-[1fr_1.4fr] lg:items-center">
          <div className="flex flex-wrap gap-8">
            <a href="mailto:hello@frontrow.events" className="flex items-center gap-3 group">
              <span className="grid size-11 place-items-center rounded-2xl border border-border bg-background text-primary group-hover:border-primary/60">
                <Mail className="size-5" />
              </span>
              <div>
                <p className="text-xs text-muted-foreground">Email</p>
                <p className="text-sm font-semibold">hello@frontrow.events</p>
              </div>
            </a>
            <a href="tel:+919876543210" className="flex items-center gap-3 group">
              <span className="grid size-11 place-items-center rounded-2xl border border-border bg-background text-primary group-hover:border-primary/60">
                <Phone className="size-5" />
              </span>
              <div>
                <p className="text-xs text-muted-foreground">Phone</p>
                <p className="text-sm font-semibold">+91 98765 43210</p>
              </div>
            </a>
          </div>

          <form onSubmit={onSubscribe} className="grid gap-2.5 sm:grid-cols-[1fr_1.2fr_auto]">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Name"
              aria-label="Subscriber name"
              className="h-11 rounded-xl bg-background"
            />
            <Input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
              aria-label="Subscriber email"
              className="h-11 rounded-xl bg-background"
            />
            <Button
              type="submit"
              className="h-11 rounded-xl bg-stage px-6 font-semibold text-primary-foreground shadow-glow"
            >
              Subscribe
            </Button>
          </form>
        </div>

        {/* Bottom links */}
        <div className="mt-10 grid gap-8 sm:grid-cols-3">
          <div>
            <p className={heading}>Categories</p>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2">
              {CATEGORIES.map((c) => (
                <li key={c}>
                  <Link to={`/?category=${encodeURIComponent(c)}#events`} className={link}>
                    {c}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className={heading}>Quick Menu</p>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2">
              <li>
                <Link to="/" className={link}>
                  Home
                </Link>
              </li>
              <li>
                <Link to="/about" className={link}>
                  About us
                </Link>
              </li>
              <li>
                <Link to="/contact" className={link}>
                  Contact us
                </Link>
              </li>
              <li>
                <Link to="/?view=calendar#events" className={link}>
                  Calendar
                </Link>
              </li>
              <li>
                <Link to="/past-events" className={link}>
                  Past Events
                </Link>
              </li>
              <li>
                <Link to="/bookings" className={link}>
                  My Bookings
                </Link>
              </li>
              <li>
                <Link to="/admin" className={link}>
                  Admin
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className={heading}>Location</p>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2">
              {CITIES.map((c) => (
                <li key={c}>
                  <Link to={`/city/${encodeURIComponent(c)}`} className={link}>
                    {c}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <div className="border-t border-border py-5 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} frontrow. All Rights Reserved. · Built for the Incubyte TDD Kata
      </div>
    </footer>
  );
}
