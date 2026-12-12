import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";
import { useAuth } from "@/hooks/use-auth";
import { friendlyError } from "@/lib/events";
import { LiveStage } from "@/components/encore/LiveStage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const registerSchema = loginSchema.extend({
  name: z.string().trim().min(2, "Name is required").max(80),
});

export function AuthPage() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [busy, setBusy] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email") ?? "");
    const password = String(fd.get("password") ?? "");
    const name = String(fd.get("name") ?? "");

    const parsed =
      mode === "login"
        ? loginSchema.safeParse({ email, password })
        : registerSchema.safeParse({ email, password, name });

    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Invalid details");
      return;
    }

    setBusy(true);
    try {
      if (mode === "login") {
        await login(parsed.data.email, parsed.data.password);
        toast.success("Welcome back!");
      } else {
        await register((parsed.data as z.infer<typeof registerSchema>).name, parsed.data.email, parsed.data.password);
        toast.success("Account created — let's find a show.");
      }
      navigate("/");
    } catch (err) {
      toast.error(friendlyError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="relative isolate grid min-h-[calc(100vh-4rem)] place-items-center overflow-hidden px-4 py-16">
      <LiveStage />
      <div className="animate-rise relative w-full max-w-md rounded-3xl border border-border bg-card/85 p-8 shadow-glow backdrop-blur-xl">
        <div role="tablist" className="grid grid-cols-2 rounded-full bg-muted p-1 text-sm font-semibold">
          {(["login", "register"] as const).map((m) => (
            <button
              key={m}
              role="tab"
              type="button"
              aria-selected={mode === m}
              onClick={() => setMode(m)}
              className={`rounded-full py-2 transition-all ${mode === m ? "bg-stage text-primary-foreground" : "text-muted-foreground"}`}
            >
              {m === "login" ? "Sign in" : "Register"}
            </button>
          ))}
        </div>
        <h1 className="mt-8 font-display text-3xl font-bold">
          {mode === "login" ? "Welcome back." : "Join the crowd."}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {mode === "login" ? "Your seats are waiting." : "The first account created becomes the admin."}
        </p>
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          {mode === "register" && (
            <div className="space-y-1.5">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" autoComplete="name" required />
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" autoComplete="email" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              required
              minLength={6}
            />
          </div>
          <Button
            type="submit"
            disabled={busy}
            className="h-12 w-full rounded-full bg-stage text-base font-semibold text-primary-foreground shadow-glow"
          >
            {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
          </Button>
        </form>
      </div>
    </main>
  );
}

