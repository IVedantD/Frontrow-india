
---

I built the initial frontend prototype for this assessment in Lovable, which uses TanStack Start and Supabase client calls. Now I need you to translate the entire frontend into the exact technology stack required by the assessment PDF: HTML5, CSS3, Tailwind CSS, and React (using React 19, TypeScript, Vite, Tailwind CSS v4, React Router, and TanStack Query) inside a dedicated `frontend/` folder. Do not break any existing UI layout, dark stage theme, animations, or booking/filtering features, and remove all Lovable, TanStack Start SSR, and Supabase dependencies so it works as a clean standalone SPA against our REST API.

---

Read the attached TDD Kata PDF carefully from top to bottom. Compare every requirement (backend API endpoints, business rules, database requirement, frontend SPA features, and test expectations) against my current React prototype in `src/`. Tell me honestly what already matches, what is missing, and what I should add to stand out from other candidates. Don't edit any files yet - just give me the gap analysis.

---

Look at BookMyShow (`in.bookmyshow.com/explore/events`) and IndiaEve (`indiaeve.com`). Based on our current dark theme UI, suggest concrete frontend upgrades that would make this app feel like a real Indian ticketing platform not a basic assessment form. Keep suggestions practical and tailored to our existing components.

---

Instead of keeping everything tied to the hosted prototype setup, I want a clean two-folder structure: `frontend/` (pure React + TypeScript + Vite + Tailwind SPA) and `backend/` (Node.js + TypeScript + Express REST API). Write a step-by-step plan first so we can build and test this piece by piece without breaking anything.

---

Start Phase 1. Create `frontend/` as a standalone Vite + React + TypeScript + Tailwind CSS v4 project using `react-router-dom` and React Query. Keep our dark stage theme tokens (`bg-stage`, `text-stage`, `shadow-glow` in `styles.css`), and don't bring over any Supabase or server-side template dependencies.

---

Inside `frontend/src/api/`, build a clean fetch wrapper that attaches `Authorization: Bearer <token>` from localStorage and parses JSON errors cleanly. Update `use-auth` so login and registration hit `POST /api/auth/login` and `POST /api/auth/register` and persist the user + role (`user` or `admin`). Make sure existing components don't crash if the token is missing or expired.

---

Move our FrontRow UI components (`EventCard`, `BookDialog`, `CalendarView`, `CityStrip`, `EventForm`, `SiteHeader`, `SiteFooter`, `AdminAnalytics`, `TicketPass`, `SeatMeter`) into `frontend/src/components/encore/`. Update all navigation links to `react-router-dom` and wire `BookDialog` to `POST /api/events/:id/book`. Keep the UI styling identical and make sure `npm run build` passes.

---

Create the pages in `frontend/src/pages/` (`HomePage`, `EventDetailPage`, `AuthPage`, `BookingsPage`, `AdminPage`, `AboutPage`, `ContactPage`) and wire them in `App.tsx`. Protect `/bookings` and `/admin` so unauthenticated users redirect to `/auth`, and non-admins see an "Admins only" message on `/admin`. Verify TypeScript, ESLint, and existing frontend unit tests.

---

When I open `http://localhost:5173`, the browser immediately scrolls down to "Popular right now" instead of staying at the top hero section. Find out why this is happening (check `useEffect` and React `StrictMode` in `HomePage.tsx`) and fix it so opening `/` always starts at the top. Don't break the search bar scroll when submitting a query.

---

Two issues on the home page:
1. All event card images are broken because they still point to `/__l5e/assets-v1/...` paths that don't exist locally. Generate/add local category images in `frontend/public/images/` and wire them up in `events.ts`.
2. There is an "All Cities" dropdown in the header AND another "All cities" dropdown inside the hero search bar. Remove the duplicate one from the hero search bar and only keep the header picker.

---

I added a few new features to the prototype: an auto-playing Spotlight carousel (`FeaturedEvents`), a 10% first-booking discount + popup (`OfferDialog`), a richer sticky `EventDetailPage`, and a `/past-events` archive page. Sync all of these into `frontend/` cleanly while keeping our local `/images/*.jpg` setup and REST API calls intact.

---

Two bugs I noticed while testing `HomePage`:
1. When I click a category like "Comedy" and no events match the current filter, the 5 Spotlight banners at the top disappear and get replaced by a plain text fallback. The Spotlight hero should ALWAYS stay visible with the 5 featured events regardless of filters.
2. When I click any category chip or opening an event card, the scroll position jumps weirdly (opening an event leaves me scrolled near the bottom). Fix route scroll restoration in `App.tsx` and keep filter clicks from jumping the page.

---

When I click a city like Kolkata or Hyderabad in "Find your city", it only scrolls slightly instead of showing a proper city view. Create a dedicated `/city/:city` page (`Home > Events in <City>`) with search, category filter, and sort controls - and link both `CityPicker` and `CityStrip` to it. Also upgrade `SiteFooter` to include social media icons, email, phone, a Name + Email newsletter subscribe form, and Categories / Quick Menu / Location columns.

---

Look closely at what's still happening on `http://localhost:5173`:
1. Clicking any filter chip (`Conference`, `Today`, `Tomorrow`, `Soonest first`) still snaps the page back up to the hero! Check `ScrollManager` in `App.tsx` - it's probably running on `search` param changes when it should only run on `pathname` changes.
2. The 5 Spotlight banners aren't auto-scrolling - check if hover/reduced-motion listeners are blocking autoplay.
3. Replace the text `"IG / YT / X / FB"` in the footer with real SVG logos, and remove the old Lovable heart favicon from `index.html` / `public/` and replace it with an FrontRow ticket SVG icon.

---

The cards and Spotlight look much better, but multiple events are repeating the same 6 category images. Generate unique, dark-stage-themed images for the different events (stand-up club, Delhi winter festival, indie acoustic stage, Pune tech summit, Pune rock festival, Kolkata football stadium, online coding workshop) and wire explicit `image_url` paths for each seeded event so the homepage feels alive.

---

When I open the "Book" popup on an event card, there are ugly white horizontal and vertical scrollbars around the modal. Fix the overflow and padding in `BookDialog.tsx` (especially around the negative-margin ticket notch circles) so the popup fits cleanly with zero scrollbars.

---

On `/admin`, when I hover over the "Upcoming vs past" donut chart, the tooltip text (`Upcoming : 15`) is dark/black on a dark tooltip box and overlaps the center "16 events" text. Fix `AdminAnalytics.tsx` so the tooltip text is crisp white and renders cleanly above the chart label.

---

I created a new event in "Amravati" from the Admin panel. When I search "Amravati" in the search bar it shows up, but "Amravati" is missing from the header "Pick your city" modal and the "Find your city" grid. Update `CityPicker.tsx` and `CityStrip.tsx` to dynamically merge any cities from upcoming events with the default list.

---

Found a logical bug on online events (like "Design Systems & React 19 Workshop" where city is `Online` and venue is `Live Stream (HD)`):
1. On `EventDetailPage`, it currently renders a "Find Live Stream (HD) on Google Maps" button - hide the Google Maps button for online/live-stream events and show a clear online joining-link message instead.
2. Both `TicketPass` (in-app QR modal) and `ticket-pdf.ts` (downloaded PDF) say "Show this QR at the entry gate". Change that text to "Scan this QR to join live stream" only for online events, without changing anything for physical venues.
Write unit tests for this helper too.

---

Now let's build `backend/` using Node.js, TypeScript, and Express following Red-Green-Refactor TDD. First write a comprehensive integration test suite in `backend/tests/api.test.ts` using Supertest covering:
- `POST /api/auth/register` (first user becomes admin, duplicate email returns 409) & `POST /api/auth/login`
- Protected admin event CRUD (`POST`, `PUT`, `DELETE`) & unique `event_code` check
- `GET /api/events` (upcoming only) & `GET /api/events/search` (query, category, city, date range, price range)
- `POST /api/events/:id/book` (reject 0, negative, decimal, and > seats_available without mutating seats; reject past events)
- `POST /api/events/:id/add-seats` (admin only, whole number >= 1)
- `GET /api/bookings/me` & `POST /api/bookings/:id/cancel` (owner only, before start, returns seats, blocks double cancel)
- Concurrency race test: 5 simultaneous booking requests for 2 remaining seats must only let 2 succeed.

---

Implement the backend layers cleanly in `backend/src/` (`db/`, `errors/AppError.ts`, `middleware/auth.ts`, `services/`, `routes/`, `app.ts`, `server.ts`) to pass all tests in `api.test.ts`. Keep route handlers thin - put validation with Zod in routes/services and enforce all business rules server-side.

---

Update the backend to match the frontend features:
1. Track `discount_percent` and `discount_amount` on bookings, and inside the booking transaction automatically apply a 10% discount on a user's very first booking (0% on subsequent bookings).
2. Add `GET /api/events/past` so the `/past-events` archive page works publicly without admin credentials.
3. Update `backend/tests/api.test.ts` to verify both discount behavior and `/api/events/past`.

---

Update `backend/src/db/seed.ts` so on startup it safely seeds:
- 15 realistic upcoming events across all 8 cities (`Mumbai`, `Bengaluru`, `New Delhi`, `Hyderabad`, `Pune`, `Kolkata`, `Goa`, `Online`) and all 6 categories.
- Two demo accounts so recruiters can test both roles immediately: `admin@frontrow.events` (`Admin@123`) and `user@frontrow.events` (`User@123`).
Make sure seeding is idempotent and doesn't overwrite existing user bookings.

---

To make the backend production-ready:
1. Add an OpenAPI 3.0 spec (`backend/src/docs/openapi.ts`) and serve interactive Swagger UI at `/api/docs` (plus `/api/docs.json`).
2. Add `helmet` security headers and `express-rate-limit` on `/api/auth` and `/api/events` (skip rate limits during Vitest runs so tests never flake).
3. Add a test verifying `/api/docs.json` returns the OpenAPI spec.

---

On the `/admin` dashboard, let admins inspect who booked tickets for any specific event:
1. Add `GET /api/events/:id/bookings` (Admin only, returning user name, email, tickets, total price, discount, status, and booking time) + tests for admin vs non-admin access.
2. Add an Attendees button on each event row in `AdminPage.tsx` opening a modal with a "Download CSV" export button.

---

Two frontend polish & quality tasks:
1. Enable 15-second background polling (`refetchInterval`) on `EventDetailPage` so seat availability updates live without manual refresh.
2. Add React Testing Library tests in `frontend/src/test/components.test.tsx` for `BookDialog` (disabled when sold out), `AuthPage` (tab switching), and `TicketPass`.

---

Add a root `package.json` with a zero-dependency Node script (`scripts/dev.mjs`) so `npm run dev` starts both `backend` and `frontend` together, and `npm test` / `npm run build` run both suites. Also add `.github/workflows/ci.yml` to run backend and frontend tests, lint, and builds on push.

---

I want to deploy the backend on Render's free tier, where local SQLite files reset on sleep/redeploy. Migrate `backend/` from `better-sqlite3` to MongoDB using Mongoose:
1. Create Mongoose schemas in `backend/src/db/models.ts` (`User`, `Event`, `Booking`) with proper unique indexes on `email` and `event_code`, and serialize `_id` to `id` so the frontend API contract stays 100% unchanged.
2. Use atomic `findOneAndUpdate` (`seats_available: { $gte: tickets }` + `$inc`) in `bookingsService.ts` so concurrent booking requests still cannot oversell, and atomic status updates for `cancelBooking`.
3. Use `mongodb-memory-server` in `backend/tests/api.test.ts` so all 18 integration & concurrency tests run against real MongoDB without external setup.

---

During the first `mongodb-memory-server` test run, Vitest timed out at 60s while downloading the MongoDB binary, and Mongoose 9 logged a deprecation warning for `{ new: true }`. Increase `hookTimeout` in `backend/vitest.config.ts`, guard `mongod.stop()` in `afterAll`, and replace `{ new: true }` with `{ returnDocument: "after" }` across services so tests run cleanly with zero warnings.

---

GitHub Actions passed the `backend` job, but `frontend` failed on Ubuntu. Check why: `package-lock.json` was generated on Windows, which can break `npm ci` for platform-native Rollup/Tailwind binaries on Linux. Update `.github/workflows/ci.yml` to use `npm install` instead of `npm ci` on Ubuntu.

---

The CI logs show all 47 frontend tests pass, then Vitest fails with `Unhandled Rejection: ReferenceError: window is not defined` originating in `src/test/components.test.tsx` after jsdom tears down. Inspect `TicketPass.tsx` - its `useEffect` fires `import("qrcode").then(setQr)` asynchronously after unmount. Add a `cancelled` cleanup guard in `TicketPass.tsx`, `await` the QR image in `components.test.tsx`, and add `cleanup()` in `afterEach`.

---

Clean up the root directory by removing all unused prototype files (`src/`, `drizzle/`, `supabase/`, `.lovable/`, old root `tsconfig.json`, `vite.config.ts`, etc.) so only `backend/`, `frontend/`, `.github/`, `scripts/`, `package.json`, `.gitignore`, and `README.md` remain. Also update `.gitignore` to ignore `.env`, `.env.*` (keeping `.env.example`), local `.db`/`.sqlite` files, `data/`, and `coverage/` before pushing to GitHub.

---

Do a final check of every business rule in the PDF (especially whole-number ticket validation, no seat mutation on invalid requests, no past-event bookings, and owner-only cancellation). Then write a clear, natural `README.md` with local setup instructions, API endpoint table, demo credentials, test report summary, screenshot links, and the "My AI Usage" section. Don't push or deploy anything without my confirmation.

---

I noticed a bug risk in `PUT /api/events/:id`: when an admin updates an event's code to match another existing event's `event_code`, it shouldn't throw a raw 500 database error, and updating the *same* event without changing its own `event_code` must still succeed. Check `eventsService.update()`, return a clean `409 Conflict` message when another event already owns that code, and add test cases in `backend/tests/api.test.ts` covering both same-event updates and cross-event code collisions.

---

In `BookDialog` and `bookingsService.bookEvent`, make sure that if an admin changes an event's `ticket_price` *after* a user has already booked, the user's existing booking record and My Bookings / PDF receipt still show the price at the time of booking (`unit_price` and `total_price`), not the new price. Verify this flow in `bookingsService.ts` and add a test case that updates the event price after booking and asserts the stored booking total stays unchanged.

---

I want to be 100% sure two users clicking "Confirm" at the exact same millisecond for the last remaining ticket can never both succeed or drive `seats_available` negative. Review `bookingsService.bookEvent` and the Mongoose schema constraints (`min: 0`), and add a concurrency test in `api.test.ts` that fires parallel requests for `2` tickets each when only `3` seats remain - asserting that 1 succeeds, the rest fail cleanly with `400`, and `seats_available` ends at `1`.

---

Check every cancellation edge case on `POST /api/bookings/:id/cancel` and `BookingsPage`:
1. If an event's `starts_at` has already passed, the backend must reject cancellation with `400` and the UI must hide/disable the Cancel button via `canCancel()`.
2. If a user double-clicks Cancel or sends two concurrent cancel requests for the same booking, the second request must fail cleanly without adding the tickets back twice to `seats_available`.
Add unit tests in `booking-rules.test.ts` and integration tests in `api.test.ts` for both scenarios.

---

Test what happens if someone bypasses the frontend UI and sends `POST /api/events/:id/book` directly via curl/Postman with `{"tickets": 0}`, `{"tickets": -3}`, `{"tickets": 1.5}`, `{"tickets": "two"}`, or `{"tickets": 999}` when only 5 seats exist. Make sure Zod and `bookEvent` reject every invalid payload with `400`, return a clear error string, and verify in tests that `seats_available` remains untouched.

---

Audit every admin-only route (`POST /api/events`, `PUT /api/events/:id`, `DELETE /api/events/:id`, `POST /api/events/:id/add-seats`, `GET /api/events/:id/bookings`) and verify that:
1. Missing or tampered JWT tokens return `401 Unauthorized`.
2. A valid JWT from a standard `user` role returns `403 Forbidden`.
3. Add explicit negative test cases for each route in `api.test.ts` so no admin endpoint is accidentally left open.

---

While testing `GET /api/events/search`, check what happens when a user filters with `minPrice=0` (`Free` events), `maxPrice=0`, or a `to` date (`YYYY-MM-DD`) where events happen later that evening. Make sure `minPrice=0` isn't skipped as falsy in `eventsQuery` or `eventsService.search()`, and that `to` includes the full end of that day (`23:59:59.999Z`). Add test cases in `discovery.test.ts` and `api.test.ts` for free-event filtering and date boundaries.

---

If a user's stored JWT in `localStorage` is corrupted or expired and the backend returns `401`, the frontend shouldn't get stuck showing broken authenticated pages. Check `use-auth.tsx` and `api/client.ts` so invalid stored JSON is cleared safely on startup and auth errors surface a clean toast message. Add component tests in `components.test.tsx` to verify auth error handling and form validation.

---

When a user books tickets in `BookDialog` and closes the modal, the seat count on `EventCard` and `EventDetailPage` doesn't update until I manually refresh the browser. Check our React Query cache invalidation in `BookDialog.tsx` and `BookingsPage.tsx` so both `["events"]` and `["bookings"]` queries refetch right after booking or cancelling. Also make sure the ticket counter resets back to `1` when reopening the dialog.

---

Review our JWT authentication flow end-to-end (`authRoutes.ts`, `authService.ts`, `middleware/auth.ts`). Make sure:
1. `register` rejects any `role` field sent in the request body so a user can never self-assign `admin`.
2. `email` is trimmed and lowercased before checking uniqueness or querying MongoDB.
3. `password_hash` is never serialized or returned in any API response.
4. `login` returns the exact same `401 Invalid email or password` message for both unknown emails and wrong passwords so attackers can't enumerate accounts.

---

When I tested the PDF e-ticket download on a free event (`ticket_price: 0`), check how `ticket-pdf.ts` and `BookDialog.tsx` display `Rs. 0` and whether the 10% first-booking discount calculation breaks or shows `-Rs. 0`. Make sure free events skip showing a `0` discount savings line and cleanly render `Rs. 0` on the PDF and QR pass.

---

On mobile screens (375px wide), the header navigation links (`Discover`, `Calendar`, `Past Events`, `My Bookings`, `Admin`) wrap onto two lines or crowd the `CityPicker`. Make the header responsive: hide secondary labels on small screens using `sr-only` / `hidden md:inline`, keep icons aligned, and test that nothing overflows horizontally.

---

I want our booking business rules (`canBook`, `validateTickets`, `totalPrice`, `bookingPricing`, `canCancel`, `validateSeatsToAdd`) to live in a pure, framework-free TypeScript module (`frontend/src/lib/booking-rules.ts`) so we can unit test them in isolation without mounting React components. Extract any inline checks from `BookDialog`, `BookingsPage`, and `AdminPage` into `booking-rules.ts` and write Vitest cases for every boundary condition.

---

While manually testing `AdminPage`, I noticed that if there are 15+ events, scrolling through the list to find one event to edit or add seats to is slow. Add a live search bar (matching name, venue, city, or event code) and a category dropdown filter above the admin event list, and show an empty state if no events match. Don't break the `recharts` analytics section above it.

---

In `AdminPage`, add a `recharts` analytics section showing "Open seats by category" (BarChart) and "Upcoming vs past" (PieChart) using our theme's CSS custom properties (`var(--color-primary)`, `var(--color-accent)`, `var(--color-card)`) instead of hardcoded hex colors. Make sure the charts resize cleanly inside `ResponsiveContainer`.

---

When I tested creating an event in `EventForm.tsx` with lowercase `event_code` like `mum-2027`, it should automatically normalize to uppercase (`MUM-2027`) both in the frontend Zod schema and on the backend before saving to MongoDB, so `MUM-2027` and `mum-2027` are treated as the same duplicate code. Add a test in `api.test.ts` verifying case-insensitive duplicate `event_code` rejection.

---

Check what happens when a user clicks "Cancel" on a booking in `BookingsPage`. Add an `AlertDialog` confirmation step explaining how many tickets will be released and the refund amount before calling `POST /api/bookings/:id/cancel`. After cancelling, show a receipt dialog confirming the cancellation reference ID and returned ticket count.

---

While testing `EventDetailPage` on a slow network, clicking directly to `/events/:eventId` briefly flashes a "This show doesn't exist" message before the API finishes loading. Fix the loading state to render clean `Skeleton` placeholders while `isLoading` is true, and only show the not-found view when loading is done and no event was returned.

---

Check our `POST /api/events/:id/book` and `POST /api/events/:id/add-seats` endpoints for type-coercion bugs. What if a client sends `{"tickets": "2"}` (string) or `{"seats": null}` or `{}`? Make sure Zod validation rejects non-integer or non-number payloads cleanly with `400` and a readable error message instead of crashing with a 500 error.

---

Add an "Add to Calendar (.ics)" download button and a "Share" copy-link button on `EventDetailPage`. Put the `.ics` generator (`buildIcs`) in `frontend/src/lib/discovery.ts` as a pure function (escaping commas, semicolons, and newlines properly per RFC 5545) and write unit tests for `buildIcs` in `discovery.test.ts`.

---

On `HomePage`, add a "More like this" / `relatedEvents()` helper in `discovery.ts` for `EventDetailPage` so visitors see up to 3 other upcoming events in the same category or city (prioritizing same-category matches and excluding the current event or past events). Write unit tests in `discovery.test.ts` to verify sorting and exclusion.

---

Check our MongoDB schemas in `backend/src/db/models.ts` for query performance as the catalog grows. Add indexes on `starts_at`, `category`, and `city` on `Event`, and on `user_id` and `event_id` on `Booking`, so upcoming event queries, search filters, and `/api/bookings/me` stay fast without full collection scans.

---

When I tested searching events with special regex characters like `C++` or `(Live)` in `GET /api/events/search?q=...`, MongoDB threw a `SyntaxError` in the RegExp constructor. Escape regex metacharacters (`escapeRegex`) before building the search `RegExp` in `eventsService.ts`, and verify searching with special characters returns `200` safely.

---

Check our CORS and security middleware setup in `backend/src/app.ts` before deployment. Make sure `CORS_ORIGIN` is configurable via environment variable (defaulting to `http://localhost:5173` locally), `helmet` is enabled, and unknown routes return a consistent JSON `404 { error: "Not found" }` instead of an Express HTML error page.

---

Prepare the project for deploying the frontend on Vercel and the backend on Render:
1. Check `frontend/src/api/client.ts` so `VITE_API_URL` works in production while Vite's `/api` proxy still works in local dev when `VITE_API_URL` is empty.
2. Verify `backend/package.json` has clean `"build": "tsc"` and `"start": "node dist/server.js"` scripts using `process.env.PORT`.
3. Run `npm test` and `npm run build` from the root to confirm both projects pass with zero errors.
