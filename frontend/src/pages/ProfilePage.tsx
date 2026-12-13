import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { toast } from "sonner";
import { ArrowRight, KeyRound, LogOut, Mail, Phone, ShieldCheck, Ticket, UserRound } from "lucide-react";
import { apiRequest } from "@/api/client";
import type { AuthUser } from "@/api/types";
import { useAuth } from "@/hooks/use-auth";
import { formatINR, friendlyError, myBookingsQuery } from "@/lib/events";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ProfilePage() {
  const { user, updateProfile, changePassword, logout } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data: bookings = [] } = useQuery(myBookingsQuery());

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    logout();
    navigate("/auth", { replace: true });
  }

  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    let active = true;
    apiRequest<AuthUser>("/api/auth/profile")
      .then((p) => {
        if (!active) return;
        setName(p.name ?? "");
        setPhone(p.phone ?? "");
      })
      .catch(() => {
        // Fallback to cached auth user state
      });
    return () => {
      active = false;
    };
  }, []);

  async function onSaveProfile(e: FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error("Name must be at least 2 characters");
      return;
    }
    setSavingProfile(true);
    try {
      await updateProfile(name.trim(), phone.trim());
      toast.success("Profile updated");
    } catch (err) {
      toast.error(friendlyError(err));
    } finally {
      setSavingProfile(false);
    }
  }

  async function onChangePassword(e: FormEvent) {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error("New password must be at least 6 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("New password and retyped password do not match");
      return;
    }
    setSavingPassword(true);
    try {
      await changePassword(currentPassword, newPassword);
      toast.success("Password updated — use your new password next time you sign in");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      toast.error(friendlyError(err));
    } finally {
      setSavingPassword(false);
    }
  }

  const confirmed = bookings.filter((b) => b.status === "confirmed");
  const totalSpent = confirmed.reduce((s, b) => s + Number(b.total_price), 0);
  const recentBookings = bookings.slice(0, 3);

  return (
    <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
            Account settings
          </p>
          <h1 className="mt-2 font-display text-4xl font-bold">My Profile</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider">
            {user?.role === "admin" ? (
              <>
                <ShieldCheck className="size-3.5 text-primary" /> Admin
              </>
            ) : (
              <>
                <UserRound className="size-3.5 text-accent" /> Member
              </>
            )}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={signOut}
            className="rounded-full border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <LogOut className="size-3.5" /> Sign out
          </Button>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {/* Profile Details Form */}
        <section className="rounded-3xl border border-border bg-card p-6">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-stage text-primary-foreground">
              <UserRound className="size-4" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold">Personal details</h2>
              <p className="text-xs text-muted-foreground">
                Update your display name and mobile number.
              </p>
            </div>
          </div>

          <form onSubmit={onSaveProfile} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="profile-email" className="flex items-center gap-1.5">
                <Mail className="size-3.5 text-muted-foreground" /> Email ID
              </Label>
              <Input
                id="profile-email"
                value={user?.email ?? ""}
                disabled
                className="opacity-75"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-name">Full name</Label>
              <Input
                id="profile-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                minLength={2}
                maxLength={80}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-phone" className="flex items-center gap-1.5">
                <Phone className="size-3.5 text-muted-foreground" /> Mobile number
              </Label>
              <Input
                id="profile-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                maxLength={20}
              />
            </div>

            <Button
              type="submit"
              disabled={savingProfile}
              className="w-full rounded-full bg-stage font-semibold text-primary-foreground shadow-glow"
            >
              {savingProfile ? "Saving…" : "Save profile"}
            </Button>
          </form>
        </section>

        {/* Change Password Form */}
        <section className="rounded-3xl border border-border bg-card p-6">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-secondary text-accent">
              <KeyRound className="size-4" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold">Change password</h2>
              <p className="text-xs text-muted-foreground">
                Verify your current password to set a new one.
              </p>
            </div>
          </div>

          <form onSubmit={onChangePassword} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="current-password">Current password</Label>
              <Input
                id="current-password"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="new-password">New password</Label>
              <Input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                required
                minLength={6}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirm-password">Retype new password</Label>
              <Input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                required
                minLength={6}
              />
            </div>

            <Button
              type="submit"
              disabled={savingPassword}
              variant="outline"
              className="w-full rounded-full font-semibold"
            >
              {savingPassword ? "Updating…" : "Update password"}
            </Button>
          </form>
        </section>
      </div>

      {/* My Bookings Summary */}
      <section className="mt-8 rounded-3xl border border-border bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-secondary text-primary">
              <Ticket className="size-4" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold">My Bookings</h2>
              <p className="text-xs text-muted-foreground">
                {confirmed.length} active booking{confirmed.length === 1 ? "" : "s"} ·{" "}
                {formatINR(totalSpent)} spent
              </p>
            </div>
          </div>
          <Button asChild variant="outline" size="sm" className="rounded-full">
            <Link to="/bookings">
              View all bookings <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>

        {recentBookings.length === 0 ? (
          <p className="mt-5 text-sm text-muted-foreground">
            You haven&apos;t booked any tickets yet.{" "}
            <Link to="/" className="text-primary hover:underline">
              Explore upcoming shows
            </Link>
            .
          </p>
        ) : (
          <ul className="mt-5 divide-y divide-border rounded-2xl border border-border">
            {recentBookings.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 p-3.5 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{b.event?.name ?? "Event"}</p>
                  <p className="text-xs text-muted-foreground">
                    #{b.id.slice(0, 8).toUpperCase()} ·{" "}
                    {format(new Date(b.booked_at), "d MMM yyyy")} · {b.tickets} ticket
                    {b.tickets > 1 ? "s" : ""}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">{formatINR(Number(b.total_price))}</p>
                  <p
                    className={`text-[11px] font-bold uppercase ${
                      b.status === "cancelled" ? "text-muted-foreground" : "text-success"
                    }`}
                  >
                    {b.status}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

