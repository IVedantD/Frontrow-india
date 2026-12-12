import { Link } from "@tanstack/react-router";
import { Ticket } from "lucide-react";
import { CATEGORIES, CITIES } from "@/lib/events";

export function SiteFooter() {
  const h = "text-xs font-semibold uppercase tracking-[0.2em] text-foreground";
  const a = "text-sm capitalize text-muted-foreground transition-colors hover:text-foreground";
  return (
    <footer className="border-t border-border bg-card/40">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Link to="/" className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-lg bg-stage shadow-glow">
              <Ticket className="size-4 text-primary-foreground" />
            </span>
            <span className="font-display text-lg font-bold">
              encore<span className="text-primary">.</span>
            </span>
          </Link>
          <p className="mt-4 max-w-xs text-sm text-muted-foreground">
            Concerts, cricket, theatre, comedy and festivals across India — booked in seconds.
          </p>
        </div>
        <div>
          <p className={h}>Categories</p>
          <ul className="mt-4 space-y-2">
            {CATEGORIES.map((c) => (
              <li key={c}>
                <Link to="/" search={{ category: c }} hash="events" className={a}>
                  {c}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className={h}>Cities</p>
          <ul className="mt-4 space-y-2">
            {CITIES.map((c) => (
              <li key={c}>
                <Link to="/" search={{ city: c }} hash="events" className={a}>
                  {c}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className={h}>Encore</p>
          <ul className="mt-4 space-y-2">
            <li>
              <Link to="/about" className={a}>
                About us
              </Link>
            </li>
            <li>
              <Link to="/contact" className={a}>
                Contact us
              </Link>
            </li>
            <li>
              <Link to="/bookings" className={a}>
                My Bookings
              </Link>
            </li>
            <li>
              <Link to="/admin" className={a}>
                Admin
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border py-5 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} encore. · Made for the Incubyte TDD kata
      </div>
    </footer>
  );
}
