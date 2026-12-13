import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Mail, MapPin, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function ContactPage() {
  const [sent, setSent] = useState(false);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSent(true);
    toast.success("Message received — we'll get back to you soon.");
    e.currentTarget.reset();
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">Get in touch</p>
      <h1 className="mt-3 font-display text-4xl font-extrabold">Contact FrontRow</h1>
      <p className="mt-3 text-muted-foreground">
        Questions about group bookings, venue partnerships, or your tickets? Drop us a note.
      </p>

      <div className="mt-10 grid gap-8 md:grid-cols-[1fr_1.4fr]">
        <div className="space-y-4 rounded-3xl border border-border bg-card p-6">
          <div className="flex items-start gap-3">
            <Mail className="mt-0.5 size-5 text-primary" />
            <div>
              <p className="font-semibold">Support</p>
              <p className="text-sm text-muted-foreground">support@frontrow.events</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <MapPin className="mt-0.5 size-5 text-primary" />
            <div>
              <p className="font-semibold">Headquarters</p>
              <p className="text-sm text-muted-foreground">Bengaluru & Mumbai, India</p>
            </div>
          </div>
        </div>

        <form onSubmit={onSubmit} className="space-y-4 rounded-3xl border border-border bg-card p-6">
          <div className="space-y-1.5">
            <Label htmlFor="contact-name">Name</Label>
            <Input id="contact-name" name="name" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="contact-email">Email</Label>
            <Input id="contact-email" name="email" type="email" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="contact-message">Message</Label>
            <Textarea id="contact-message" name="message" rows={4} required />
          </div>
          <Button type="submit" className="rounded-full bg-stage text-primary-foreground shadow-glow">
            <Send className="size-4" /> {sent ? "Send another message" : "Send message"}
          </Button>
        </form>
      </div>
    </main>
  );
}

