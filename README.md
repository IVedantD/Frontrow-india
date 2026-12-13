# FrontRow — Event Ticket Booking System

FrontRow is a full-stack Event Ticket Booking System built for the **Incubyte TDD Kata**. Users can discover upcoming concerts, sports, theatre, comedy, conferences, and festivals across Indian cities, search and filter events, book tickets with atomic seat locking, download QR-coded PDF e-tickets, and cancel eligible bookings. Admins can create, edit, and delete events, add seats, inspect analytics, and export attendee lists as CSV.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, React Router, TanStack Query, Recharts, jsPDF, QRCode
- **Backend:** Node.js, TypeScript, Express 5, Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, Zod, Helmet, Express Rate Limit, Swagger UI (`/api/docs`)
- **Database:** MongoDB (Mongoose ODM; `mongodb-memory-server` for isolated integration tests)
- **Testing:** Vitest, Supertest, React Testing Library

---

## Project Structure

```text
.
├── backend/                  # Express + TypeScript + MongoDB REST API
│   ├── src/
│   │   ├── db/               # Mongoose connection, schemas, and seed script
│   │   ├── docs/             # OpenAPI 3.0 specification (/api/docs)
│   │   ├── errors/           # Domain AppError class
│   │   ├── middleware/       # JWT auth & admin role guards
│   │   ├── routes/           # /api/auth, /api/events, /api/bookings
│   │   ├── services/         # Auth, Events, and Bookings business logic
│   │   ├── app.ts            # Express app (exported for Supertest)
│   │   └── server.ts         # Server entrypoint
│   └── tests/                # API integration & concurrency tests
├── frontend/                 # React 19 + Tailwind v4 SPA
│   └── src/
│       ├── api/              # Typed REST client with JWT Bearer header
│       ├── components/       # UI primitives & FrontRow components
│       ├── hooks/            # Auth context & state
│       ├── lib/              # Pure booking rules, discovery helpers, PDF generator
│       ├── pages/            # Home, City, Event Detail, Auth, My Bookings, Admin, Past Events
│       └── test/             # Unit & React Testing Library component tests
├── prompts/                  # Raw AI chat history exports (add before final submission)
├── scripts/                  # Full-stack local dev runner
└── package.json              # Root scripts (dev, test, build)
```

---

## Business Rules Implemented

- **Unique Event Code:** Adding or updating an event with an existing `event_code` is rejected with `409 Conflict`.
- **Ticket Count Validation:** Ticket count must be a whole number `>= 1` and `<= seats_available`. Invalid requests (`0`, negative, decimal, or exceeding available seats) return `400 Bad Request` and never alter `seats_available`.
- **No Past Events:** Events whose `starts_at` timestamp has passed cannot be booked.
- **Atomic Seat Reservation:** Bookings use MongoDB atomic `findOneAndUpdate` (`seats_available: { $gte: tickets }` + `$inc`), preventing overselling under concurrent requests.
- **First-Booking Discount:** A user's first booking automatically receives a 10% discount; subsequent bookings pay full price.
- **Booking Record & Cancellation:** Every booking stores user, event, ticket count, unit price, total price, discount details, timestamp, and status (`confirmed` / `cancelled`). Only the booking owner can cancel before the event starts; cancelling returns seats to `seats_available` and cannot be done twice.

---

## API Endpoints

Interactive Swagger documentation is available at `http://localhost:4000/api/docs` when the backend is running.

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register user (first registered user becomes `admin`) |
| `POST` | `/api/auth/login` | Public | Log in and receive JWT |
| `GET` | `/api/events` | Public | List upcoming events (`?includePast=true` for admin) |
| `GET` | `/api/events/search` | Public | Search by `q`, `category`, `city`, `from`, `to`, `minPrice`, `maxPrice` |
| `GET` | `/api/events/past` | Public | List past events archive |
| `GET` | `/api/events/:id` | Public | Get single event details |
| `POST` | `/api/events` | Admin | Create a new event |
| `PUT` | `/api/events/:id` | Admin | Update event details |
| `DELETE` | `/api/events/:id` | Admin | Delete an event |
| `POST` | `/api/events/:id/add-seats` | Admin | Add seats to an event |
| `GET` | `/api/events/:id/bookings` | Admin | View attendee bookings for an event |
| `POST` | `/api/events/:id/book` | Auth | Book tickets for an event |
| `GET` | `/api/bookings/me` | Auth | View logged-in user's bookings |
| `POST` | `/api/bookings/:id/cancel` | Auth | Cancel a booking (owner only, before start) |

---

## Local Setup & Run Instructions

### Prerequisites
- Node.js `v20+` (tested on `v22.12.0`)
- A MongoDB connection string (local MongoDB or free MongoDB Atlas cluster)

### 1. Install dependencies
```bash
cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure environment variables
Create `backend/.env` from `backend/.env.example`:
```env
PORT=4000
JWT_SECRET=change-me-to-a-strong-secret
MONGODB_URI=mongodb://127.0.0.1:27017/frontrow
CORS_ORIGIN=http://localhost:5173
```

### 3. Run both servers together (from repo root)
```bash
npm run dev
```
- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:4000`
- **Swagger UI:** `http://localhost:4000/api/docs`

On startup, the backend automatically seeds **15 upcoming events** across Indian cities and two demo accounts:
- **Admin:** `admin@frontrow.events` / `Admin@123`
- **User:** `user@frontrow.events` / `User@123`

---

## Test Report

Run the complete test suite from the root directory:
```bash
npm test
```

Latest verified test run:
- **Backend (`backend/tests/api.test.ts`):** **18 / 18 passed**
  - Auth registration (first-user admin promotion, duplicate email rejection, login validation)
  - Admin-only event CRUD & duplicate `event_code` rejection
  - Search & filtering (`q`, `city`, price range, `/api/events/past`)
  - Booking validation (`0`, negative, decimal, over-capacity rejection without seat mutation)
  - 10% first-booking discount & subsequent full-price booking
  - Owner-only pre-event cancellation, seat restoration, and double-cancel prevention
  - Concurrency test (5 simultaneous requests for 2 remaining seats: 2 succeed, 3 fail, 0 seats left)
  - Admin attendee list & `/api/docs.json` OpenAPI spec
- **Frontend (`frontend/src/test/`):** **47 / 47 passed** (4 test files)
  - `booking-rules.test.ts` (19 tests)
  - `discovery.test.ts` (19 tests)
  - `date-presets.test.ts` (4 tests)
  - `components.test.tsx` (5 tests: `BookDialog`, `AuthPage`, `TicketPass`, online/live-stream QR rules)
- **Lint & Build:** `frontend` ESLint passed with **0 errors**; both `backend` (`tsc`) and `frontend` (`tsc -b && vite build`) compiled cleanly.

---

## Screenshots

### Home & Spotlight Carousel
![Home & Spotlight Carousel](docs/screenshots/home.png)

### Event Detail & Booking Modal
![Event Detail & Booking Modal](docs/screenshots/booking.png)

### My Bookings & QR Pass
![My Bookings & QR Pass](docs/screenshots/bookings.png)

### Admin Dashboard & Analytics
![Admin Dashboard & Analytics](docs/screenshots/admin.png)

![Admin Event Management](docs/screenshots/admins.png)

---

## My AI Usage

I used AI tools throughout this project as a pair-programming partner while keeping full ownership of the architecture, business rules, and final verification.

### Tools Used
- **Lovable:** Used early on to prototype the initial React + Tailwind UI layout, dark stage color palette, and component structure.
- **Cursor, Antigravity:** Used to plan the migration into a standalone `frontend/` + `backend/` repository, design the Express + MongoDB REST API, write Vitest/Supertest cases, and debug edge cases.

### How I Used Them
- I started by prototyping the UI look and feel (spotlight carousel, city picker, filters, and e-ticket layout) and reviewing every screen against the assessment requirements.
- When moving to the full-stack architecture, I used AI to scaffold the Express routes, Mongoose models, and Swagger docs, and then reviewed and refined the atomic seat-decrement queries and error handling so invalid ticket counts or concurrent requests can never oversell seats.
- I also used AI to track down tricky UI bugs that showed up during manual testing — like React Router scrolling back to the hero when clicking filter chips, Recharts tooltip text contrast on dark cards, Google Maps buttons appearing on online live-stream events, and an async QR import race condition that caused Vitest to fail in GitHub Actions.

### Reflection
AI speed up repetitive boilerplate (like Mongoose schemas, OpenAPI specs, and test setup) and helped me iterate much faster on UI polish. At the same time, manual testing in the browser was still essential — AI-generated code introduced subtle issues around scroll behavior, modal overflow, and test teardown timing that I only caught by actually clicking through the app and reading CI logs. Treating AI as an assistant rather than blindly accepting output made the final codebase much cleaner and more reliable.
