export const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "FrontRow Event Ticket Booking API",
    version: "1.0.0",
    description:
      "RESTful API for the FrontRow Event Ticket Booking System (TDD Kata). Supports JWT authentication, event discovery/search, admin CRUD, atomic ticket booking, 10% first-booking discount, and cancellations.",
  },
  servers: [{ url: "http://localhost:4000", description: "Local development server" }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
  },
  paths: {
    "/api/health": {
      get: {
        summary: "Health check",
        tags: ["System"],
        responses: { "200": { description: "Service is healthy" } },
      },
    },
    "/api/auth/register": {
      post: {
        summary: "Register a new user (first user becomes admin)",
        tags: ["Auth"],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["name", "email", "password"],
                properties: {
                  name: { type: "string" },
                  email: { type: "string", format: "email" },
                  password: { type: "string", minLength: 6 },
                },
              },
            },
          },
        },
        responses: {
          "201": { description: "User registered with JWT" },
          "409": { description: "Email already registered" },
        },
      },
    },
    "/api/auth/login": {
      post: {
        summary: "Log in and receive JWT",
        tags: ["Auth"],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "password"],
                properties: {
                  email: { type: "string", format: "email" },
                  password: { type: "string" },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Authenticated with JWT" },
          "401": { description: "Invalid credentials" },
        },
      },
    },
    "/api/events": {
      get: {
        summary: "List upcoming events",
        tags: ["Events"],
        responses: { "200": { description: "Array of upcoming events" } },
      },
      post: {
        summary: "Create a new event (Admin only)",
        tags: ["Events"],
        security: [{ bearerAuth: [] }],
        responses: {
          "201": { description: "Event created" },
          "403": { description: "Admin access required" },
          "409": { description: "Duplicate event_code" },
        },
      },
    },
    "/api/events/search": {
      get: {
        summary: "Search events by query, category, city, date range, or price range",
        tags: ["Events"],
        parameters: [
          { name: "q", in: "query", schema: { type: "string" } },
          { name: "category", in: "query", schema: { type: "string" } },
          { name: "city", in: "query", schema: { type: "string" } },
          { name: "from", in: "query", schema: { type: "string" } },
          { name: "to", in: "query", schema: { type: "string" } },
          { name: "minPrice", in: "query", schema: { type: "number" } },
          { name: "maxPrice", in: "query", schema: { type: "number" } },
        ],
        responses: { "200": { description: "Filtered upcoming events" } },
      },
    },
    "/api/events/past": {
      get: {
        summary: "List past events archive",
        tags: ["Events"],
        responses: { "200": { description: "Array of past events" } },
      },
    },
    "/api/events/{id}": {
      get: {
        summary: "Get single event by ID",
        tags: ["Events"],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Event details" }, "404": { description: "Not found" } },
      },
      put: {
        summary: "Update event details (Admin only)",
        tags: ["Events"],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Updated event" }, "403": { description: "Admin only" } },
      },
      delete: {
        summary: "Delete an event (Admin only)",
        tags: ["Events"],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { "204": { description: "Deleted" }, "403": { description: "Admin only" } },
      },
    },
    "/api/events/{id}/book": {
      post: {
        summary: "Book tickets for an event (atomic transaction)",
        tags: ["Bookings"],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["tickets"],
                properties: { tickets: { type: "integer", minimum: 1 } },
              },
            },
          },
        },
        responses: {
          "201": { description: "Booking confirmed" },
          "400": { description: "Invalid ticket count, sold out, or event started" },
        },
      },
    },
    "/api/events/{id}/add-seats": {
      post: {
        summary: "Add seats to an event (Admin only)",
        tags: ["Events"],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["seats"],
                properties: { seats: { type: "integer", minimum: 1 } },
              },
            },
          },
        },
        responses: { "200": { description: "Updated event seats" } },
      },
    },
    "/api/events/{id}/bookings": {
      get: {
        summary: "List all attendee bookings for an event (Admin only)",
        tags: ["Events"],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Attendee booking records" } },
      },
    },
    "/api/bookings/me": {
      get: {
        summary: "Get logged-in user's bookings",
        tags: ["Bookings"],
        security: [{ bearerAuth: [] }],
        responses: { "200": { description: "User's bookings with event details" } },
      },
    },
    "/api/bookings/{id}/cancel": {
      post: {
        summary: "Cancel a booking (owner only, before event start)",
        tags: ["Bookings"],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Booking cancelled & seats returned" } },
      },
    },
  },
};

