import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { KeyRound, Mail, UserRound } from "lucide-react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { CITIES, friendlyError } from "@/lib/events";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const profileQuery = () =>
  queryOptions({
    queryKey: ["profile", "me"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const user = u.user;
      if (!user) throw new Error("Not signed in");
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return { email: user.email ?? "", userId: user.id, profile: data };
    },
  });

export const Route = createFileRoute("/_authenticated/profile")({
  loader: ({ context }) => context.queryClient.ensureQueryData(profileQuery()),
  head: () => ({
    meta: [
      { title: "My Profile — Encore" },
      { name: "description", content: "Manage your Encore profile." },
      { property: "og:title", content: "My Profile — Encore" },
      { property: "og:description", content: "Manage your Encore profile." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
  errorComponent: ({ error }) => (
    <div className="p-10 text-center text-destructive">
      {error instanceof Error ? error.message : "Error"}
    </div>
  ),
  notFoundComponent: () => <div className="p-10 text-center">Not found</div>,
});

const GENDERS = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
  { value: "prefer_not", label: "Prefer not to say" },
] as const;
type Gender = (typeof GENDERS)[number]["value"];

const profileSchema = z.object({
  full_name: z.string().trim().min(1, "Please enter your name").max(80),
  phone: z
    .string()
    .trim()
    .regex(/^(\+91[\s-]?)?[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number")
    .or(z.literal("")),
});

function ProfilePage() {
  const { data } = useSuspenseQuery(profileQuery());
  const qc = useQueryClient();
  const p = data.profile;
  const [name, setName] = useState(p?.full_name ?? "");
  const [gender, setGender] = useState<Gender | "">((p?.gender as Gender | null) ?? "");
  const [city, setCity] = useState(p?.city ?? "");
  const [phone, setPhone] = useState(p?.phone ?? "");

  const save = useMutation({
    mutationFn: async () => {
      const parsed = profileSchema.safeParse({ full_name: name, phone });
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Invalid details");
      const { error } = await supabase.from("profiles").upsert({
        user_id: data.userId,
        full_name: parsed.data.full_name,
        phone: parsed.data.phone || null,
        gender: gender || null,
        city: city || null,
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Profile saved");
      qc.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: (e) => toast.error(friendlyError(e)),
  });

  const [current, setCurrent] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const changePw = useMutation({
    mutationFn: async () => {
      if (pw.length < 8) throw new Error("New password must be at least 8 characters");
      if (pw !== pw2) throw new Error("New passwords don't match");
      const { error: signErr } = await supabase.auth.signInWithPassword({
        email: data.email,
        password: current,
      });
      if (signErr) throw new Error("Current password is incorrect");
      const { error } = await supabase.auth.updateUser({
        password: pw,
        current_password: current,
      } as { password: string });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Password updated");
      setCurrent("");
      setPw("");
      setPw2("");
    },
    onError: (e) => toast.error(friendlyError(e)),
  });

  const initials = (name || data.email)
    .split(/\s+/)
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const field = "h-11 w-full rounded-xl border border-input bg-background px-3 text-sm";

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="flex items-center gap-4">
        <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-stage font-display text-xl font-bold text-primary-foreground shadow-glow">
          {initials}
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
            Your account
          </p>
          <h1 className="truncate font-display text-3xl font-bold">{name || "My Profile"}</h1>
          <p className="flex items-center gap-1.5 truncate text-sm text-muted-foreground">
            <Mail className="size-3.5" />
            {data.email}
          </p>
        </div>
      </div>

      <form
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          save.mutate();
        }}
        className="mt-10 rounded-3xl border border-border bg-card p-6"
      >
        <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
          <UserRound className="size-5 text-primary" /> Personal details
        </h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="name">Full name</Label>
            <Input
              id="name"
              className="mt-1.5 h-11 rounded-xl"
              value={name}
              maxLength={80}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <Label>Gender</Label>
            <div className="mt-1.5 flex flex-wrap gap-2" role="radiogroup" aria-label="Gender">
              {GENDERS.map((g) => (
                <button
                  type="button"
                  key={g.value}
                  role="radio"
                  aria-checked={gender === g.value}
                  onClick={() => setGender(g.value)}
                  className={`rounded-full border px-4 py-2 text-sm transition-colors ${gender === g.value ? "border-primary bg-primary/15 text-foreground" : "border-border text-muted-foreground hover:text-foreground"}`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <Label htmlFor="city">Your nearest city</Label>
            <select
              id="city"
              className={`mt-1.5 ${field}`}
              value={city}
              onChange={(e) => setCity(e.target.value)}
            >
              <option value="">Select a city</option>
              {CITIES.filter((c) => c !== "Online").map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="phone">Mobile number</Label>
            <Input
              id="phone"
              className="mt-1.5 h-11 rounded-xl"
              placeholder="98765 43210"
              value={phone}
              maxLength={16}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
        </div>
        <Button
          type="submit"
          disabled={save.isPending}
          className="mt-6 rounded-full bg-stage px-6 font-semibold text-primary-foreground shadow-glow"
        >
          {save.isPending ? "Saving…" : "Save profile"}
        </Button>
      </form>

      <form
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          changePw.mutate();
        }}
        className="mt-6 rounded-3xl border border-border bg-card p-6"
      >
        <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
          <KeyRound className="size-5 text-primary" /> Change password
        </h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-3">
          <div>
            <Label htmlFor="cur">Current password</Label>
            <Input
              id="cur"
              type="password"
              autoComplete="current-password"
              className="mt-1.5 h-11 rounded-xl"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="new">New password</Label>
            <Input
              id="new"
              type="password"
              autoComplete="new-password"
              className="mt-1.5 h-11 rounded-xl"
              value={pw}
              onChange={(e) => setPw(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="new2">Confirm new password</Label>
            <Input
              id="new2"
              type="password"
              autoComplete="new-password"
              className="mt-1.5 h-11 rounded-xl"
              value={pw2}
              onChange={(e) => setPw2(e.target.value)}
            />
          </div>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Use 8+ characters. Common or leaked passwords are rejected for your safety.
        </p>
        <Button
          type="submit"
          variant="outline"
          disabled={changePw.isPending || !current || !pw}
          className="mt-5 rounded-full"
        >
          {changePw.isPending ? "Updating…" : "Update password"}
        </Button>
      </form>
    </main>
  );
}
