<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Booking business rules live in Postgres functions (book_event, cancel_booking, add_seats) — atomic and secure; `src/lib/booking-rules.ts` mirrors them for UI state and is unit-tested in `src/test/`.
- Admin role lives in `public.user_roles`; the first signed-up user becomes admin via trigger, so a fresh deploy always has one admin.
- Design: dark "stage" theme; use the `bg-stage`/`text-stage`/`shadow-glow` utilities and tokens in `src/styles.css`, never raw colors.
- Event art falls back to per-category CDN images in `src/lib/events.ts` when `image_url` is empty.
- Contact form submissions are stored in `contact_submissions` (anon insert-only, admin read) and listed on /admin; no owner email until a verified email domain exists.
- Home filters (q, category, city, from, to, price, view) live in the URL; `view` is UI-only and excluded from loaderDeps.
- User profile fields (name, gender, city, phone) live in `public.profiles` (owner-only RLS), created by the signup trigger.
- Cancelling sets `refund_status='pending'` + `refund_amount` inside `cancel_booking`; no payment provider, so refunds stay pending.
- E-tickets are generated client-side with jspdf + qrcode (`src/lib/ticket-pdf.ts`), dynamically imported on click.
- Discovery/sorting/price presets/urgency/.ics/bookings-filter helpers live in `src/lib/discovery.ts` (pure, tested); `sort` is client-side and excluded from loaderDeps like `view`.
- The homepage spotlight uses the browser-safe FeaturedEvents component with Embla for swipe navigation; the header is the sole city picker to avoid duplicate controls.
