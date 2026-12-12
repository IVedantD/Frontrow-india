import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Ticket, LogOut, ShieldCheck, UserRound } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { CityPicker } from "./CityPicker";

export function SiteHeader() {
  const { user, isAdmin } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const link =
    "rounded-full px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground";
  const active = { className: "bg-secondary text-foreground" };

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link to="/" className="flex shrink-0 items-center gap-2">
          <span className="grid size-8 place-items-center rounded-lg bg-stage shadow-glow">
            <Ticket className="size-4 text-primary-foreground" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight">
            encore<span className="text-primary">.</span>
          </span>
        </Link>
        <div className="mr-auto min-w-0">
          <CityPicker />
        </div>
        <nav className="flex min-w-0 items-center gap-1">
          <Link
            to="/"
            className={`${link} hidden sm:inline-flex`}
            activeOptions={{ exact: true }}
            activeProps={active}
          >
            Discover
          </Link>
          {user && (
            <Link to="/bookings" className={link} activeProps={active}>
              My Bookings
            </Link>
          )}
          {user && (
            <Link
              to="/profile"
              className={`${link} inline-flex items-center gap-1`}
              activeProps={active}
              aria-label="Profile"
            >
              <UserRound className="size-3.5" /> <span className="hidden sm:inline">Profile</span>
            </Link>
          )}
          {isAdmin && (
            <Link
              to="/admin"
              className={`${link} inline-flex items-center gap-1`}
              activeProps={active}
            >
              <ShieldCheck className="size-3.5" /> Admin
            </Link>
          )}
          {user ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={signOut}
              aria-label="Sign out"
              className="rounded-full"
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
