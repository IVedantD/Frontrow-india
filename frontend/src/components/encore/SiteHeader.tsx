import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { CalendarDays, History, Ticket, LogOut, ShieldCheck, UserRound } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { CityPicker } from "./CityPicker";

export function SiteHeader() {
  const { user, isAdmin, logout } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const isHome = location.pathname === "/";
  const isCalendar = isHome && searchParams.get("view") === "calendar";

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    logout();
    navigate("/auth", { replace: true });
  }

  const baseLink =
    "rounded-full px-2 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground sm:px-3";
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `${baseLink} ${isActive ? "bg-secondary text-foreground" : ""}`;

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6">
        <Link to="/" className="flex shrink-0 items-center gap-2">
          <span className="grid size-8 place-items-center rounded-lg bg-stage shadow-glow">
            <Ticket className="size-4 text-primary-foreground" />
          </span>
          <span className="hidden font-display text-base font-bold tracking-tight min-[440px]:inline sm:text-lg">
            frontrow<span className="text-primary">.</span>
          </span>
        </Link>
        <div className="mr-auto shrink-0">
          <CityPicker />
        </div>
        <nav className="flex shrink-0 items-center gap-0.5 sm:gap-1">
          <Link
            to="/"
            className={`${baseLink} hidden sm:inline-flex ${isHome && !isCalendar ? "bg-secondary text-foreground" : ""}`}
          >
            Discover
          </Link>
          <Link
            to="/?view=calendar#events"
            className={`${baseLink} inline-flex items-center gap-1.5 ${isCalendar ? "bg-secondary text-foreground" : ""}`}
            aria-current={isCalendar ? "page" : undefined}
          >
            <CalendarDays className="size-4" />
            <span className="hidden md:inline">Calendar</span>
            <span className="sr-only md:hidden">Calendar</span>
          </Link>
          <NavLink
            to="/past-events"
            className={(s) => `${linkClass(s)} inline-flex items-center gap-1.5`}
          >
            <History className="size-4" />
            <span className="hidden md:inline">Past Events</span>
            <span className="sr-only md:hidden">Past Events</span>
          </NavLink>
          {user && !isAdmin && (
            <NavLink
              to="/bookings"
              className={(s) => `${linkClass(s)} inline-flex items-center gap-1.5`}
              aria-label="My Bookings"
            >
              <Ticket className="size-4 md:hidden" />
              <span className="hidden md:inline">My Bookings</span>
              <span className="sr-only md:hidden">My Bookings</span>
            </NavLink>
          )}
          {user && !isAdmin && (
            <NavLink
              to="/profile"
              className={(s) => `${linkClass(s)} inline-flex items-center gap-1`}
              aria-label="Profile"
            >
              <UserRound className="size-4 sm:size-3.5" />
              <span className="hidden sm:inline">Profile</span>
            </NavLink>
          )}
          {isAdmin && (
            <NavLink
              to="/admin"
              className={(s) => `${linkClass(s)} inline-flex items-center gap-1`}
              aria-label="Admin"
            >
              <ShieldCheck className="size-4 sm:size-3.5" />
              <span className="hidden min-[400px]:inline">Admin</span>
            </NavLink>
          )}
          {user ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={signOut}
              aria-label="Sign out"
              className={`rounded-full ${isAdmin ? "inline-flex" : "hidden sm:inline-flex"}`}
            >
              <LogOut className="size-4" />
            </Button>
          ) : (
            <Button
              asChild
              size="sm"
              className="rounded-full bg-stage font-semibold text-primary-foreground shadow-glow"
            >
              <Link to="/auth">Sign in</Link>
            </Button>
          )}
        </nav>
      </div>
    </header>
  );
}
