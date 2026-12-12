import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Send, Mail, MapPin } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const schema = z.object({
  name: z.string().trim().min(1, "Please enter your name").max(100),
  email: z.string().trim().email("Please enter a valid email").max(255),
  message: z.string().trim().min(1, "Please write a message").max(2000),
});

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact us — Encore" },
      {
        name: "description",
        content: "Questions about a booking or want to list your event? Get in touch with Encore.",
      },
      { property: "og:title", content: "Contact us — Encore" },
      { property: "og:description", content: "Get in touch with the Encore team." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Contact,
});

function Contact() {
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const parsed = schema.safeParse(Object.fromEntries(new FormData(form)));
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Check the form");
      return;
    }
    setBusy(true);
    const { error } = await supabase.from("contact_submissions").insert(parsed.data);
    setBusy(false);
    if (error) {
      toast.error("Couldn't send your message. Please try again.");
      return;
    }
    form.reset();
    setSent(true);
  }

  return (
    <main className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_1.2fr]">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">Contact us</p>
        <h1 className="mt-3 font-display text-4xl font-extrabold sm:text-5xl">
          Let's talk <span className="text-stage">live.</span>
        </h1>
        <p className="mt-4 text-muted-foreground">
          A question about a booking, or an event you'd like to host on Encore? Send us a message.
        </p>
        <ul className="mt-8 space-y-3 text-sm text-muted-foreground">
          <li className="flex items-center gap-3">
            <Mail className="size-4 text-accent" /> Replies by email
          </li>
          <li className="flex items-center gap-3">
            <MapPin className="size-4 text-accent" /> India
          </li>
        </ul>
      </div>
      <form
        onSubmit={onSubmit}
        className="rounded-3xl border border-border bg-card p-6 shadow-glow sm:p-8"
      >
        {sent ? (
          <div className="py-10 text-center">
            <p className="font-display text-2xl font-semibold">Message sent 🎉</p>
            <p className="mt-2 text-muted-foreground">Thanks for reaching out.</p>
            <Button
              type="button"
              variant="outline"
              className="mt-6 rounded-full"
              onClick={() => setSent(false)}
            >
              Send another
            </Button>
          </div>
        ) : (
          <div className="grid gap-4">
            <label className="grid gap-1.5 text-sm font-medium">
              Name
              <Input name="name" maxLength={100} required />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Email
              <Input name="email" type="email" maxLength={255} required />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Message
              <Textarea name="message" rows={6} maxLength={2000} required />
            </label>
            <Button
              type="submit"
              disabled={busy}
              className="mt-2 h-11 rounded-full bg-stage font-semibold text-primary-foreground"
            >
              <Send className="size-4" /> {busy ? "Sending…" : "Send message"}
            </Button>
          </div>
        )}
      </form>
    </main>
  );
}
