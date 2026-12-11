# Encore — Event Ticket Booking System

A full-stack event ticket booking app built for the Incubyte TDD kata. Browse upcoming concerts, sports, theatre, comedy, conferences and festivals, search and filter them, book tickets and manage your bookings. Admins can create, edit and delete events and add seats.

## Stack
- **Frontend:** React 19, TanStack Start/Router, Tailwind CSS v4, shadcn/ui
- **Backend:** Lovable Cloud (PostgreSQL + JWT auth). Business rules are enforced in Postgres functions (`book_event`, `cancel_booking`, `add_seats`) with row-level security.
- **Tests:** Vitest (`bunx vitest run`)

## Business rules (enforced in the database and mirrored in `src/lib/booking-rules.ts`)
- Event codes are unique.
- Tickets: whole number ≥ 1 and ≤ seats available; invalid requests leave seats unchanged.
- Past/started events cannot be booked.
- Booking stores user, event, tickets, unit price, total price, time and status.
- Only the booker can cancel, only before the event starts, only once; seats are returned.
- The first registered account becomes admin.

## Run locally
```bash
bun install
bun run dev      # http://localhost:8080
bunx vitest run  # test suite
```

## Screenshots
_Add screenshots of the home page, booking dialog, My Bookings and Admin panel here._

## My AI Usage
_Describe the AI tools you used, how, and your reflection. Export your AI chat history into `prompts/`._
