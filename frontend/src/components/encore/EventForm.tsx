import { useState, type FormEvent } from "react";
import { format } from "date-fns";
import { z } from "zod";
import { CATEGORIES, type EventCategory, type EventRow } from "@/lib/events";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const eventSchema = z.object({
  event_code: z
    .string()
    .trim()
    .min(2, "Event code is required")
    .max(40)
    .transform((s) => s.toUpperCase()),
  name: z.string().trim().min(2, "Name is required").max(120),
  venue: z.string().trim().min(2, "Venue is required").max(120),
  city: z.string().trim().max(60),
  category: z.enum(CATEGORIES as [EventCategory, ...EventCategory[]]),
  starts_at: z.string().min(1, "Date and time are required"),
  ticket_price: z.coerce.number().min(0, "Price can't be negative"),
  seats_available: z.coerce.number().int("Seats must be a whole number").min(0),
  description: z.string().trim().max(1000),
  image_url: z.string().trim().url("Image must be a URL").or(z.literal("")),
  is_featured: z.boolean().optional(),
});
export type EventInput = z.infer<typeof eventSchema>;

export function EventForm({
  initial,
  onSubmit,
  busy,
}: {
  initial?: EventRow;
  onSubmit: (v: EventInput) => void;
  busy: boolean;
}) {
  const [error, setError] = useState<string | null>(null);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const raw = Object.fromEntries(new FormData(e.currentTarget));
    const parsed = eventSchema.safeParse({
      ...raw,
      is_featured: raw.is_featured === "on",
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid input");
      return;
    }
    setError(null);
    onSubmit({ ...parsed.data, starts_at: new Date(parsed.data.starts_at).toISOString() });
  }

  const dt = initial ? format(new Date(initial.starts_at), "yyyy-MM-dd'T'HH:mm") : "";

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <F
        label="Event code"
        name="event_code"
        defaultValue={initial?.event_code}
        placeholder="NEON-2027"
      />
      <F label="Name" name="name" defaultValue={initial?.name} />
      <F label="Venue" name="venue" defaultValue={initial?.venue} />
      <F label="City" name="city" defaultValue={initial?.city} />
      <div className="space-y-1.5">
        <Label htmlFor="category">Category</Label>
        <select
          id="category"
          name="category"
          defaultValue={initial?.category ?? "concert"}
          className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm capitalize"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c} className="bg-popover">
              {c}
            </option>
          ))}
        </select>
      </div>
      <F label="Date & time" name="starts_at" type="datetime-local" defaultValue={dt} />
      <F
        label="Ticket price (₹)"
        name="ticket_price"
        type="number"
        step="0.01"
        min="0"
        defaultValue={initial?.ticket_price?.toString()}
      />
      <F
        label="Seats available"
        name="seats_available"
        type="number"
        min="0"
        defaultValue={initial?.seats_available?.toString()}
      />
      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor="image_url">Image URL (optional)</Label>
        <Input id="image_url" name="image_url" defaultValue={initial?.image_url ?? ""} />
      </div>
      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          name="description"
          defaultValue={initial?.description ?? ""}
          rows={3}
        />
      </div>
      <label className="flex cursor-pointer items-center gap-2.5 text-sm sm:col-span-2">
        <input
          type="checkbox"
          name="is_featured"
          defaultChecked={Boolean(initial?.is_featured)}
          className="size-4 accent-primary"
        />
        <span>Show in Hero Spotlight carousel</span>
      </label>
      {error && <p className="text-sm text-destructive sm:col-span-2">{error}</p>}
      <Button
        type="submit"
        disabled={busy}
        className="rounded-full bg-stage font-semibold text-primary-foreground sm:col-span-2"
      >
        {busy ? "Saving…" : initial ? "Save changes" : "Create event"}
      </Button>
    </form>
  );
}

function F({
  label,
  name,
  ...rest
}: { label: string; name: string } & React.ComponentProps<typeof Input>) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} required={name !== "city"} {...rest} />
    </div>
  );
}
