import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { connectDatabase, disconnectDatabase } from "../src/db/database.js";

describe("FrontRow Event Ticket Booking API (TDD)", () => {
  let mongod: MongoMemoryServer;
  const app = createApp();

  let adminToken = "";
  let userToken = "";
  let otherUserToken = "";
  let futureEventId = "";
  let pastEventId = "";
  let bookingId = "";

  const futureIso = new Date(Date.now() + 7 * 24 * 3600_000).toISOString();
  const pastIso = new Date(Date.now() - 24 * 3600_000).toISOString();

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await connectDatabase(mongod.getUri());
  }, 300_000);

  afterAll(async () => {
    await disconnectDatabase();
    if (mongod) await mongod.stop();
  });

  describe("Auth (/api/auth)", () => {
    it("registers the first user as admin and returns JWT", async () => {
      const res = await request(app).post("/api/auth/register").send({
        name: "Admin User",
        email: "admin@frontrow.test",
        password: "password123",
      });
      expect(res.status).toBe(201);
      expect(res.body.token).toBeTypeOf("string");
      expect(res.body.user.role).toBe("admin");
      adminToken = res.body.token;
    });

    it("registers subsequent users with standard user role", async () => {
      const res1 = await request(app).post("/api/auth/register").send({
        name: "Regular Fan",
        email: "fan@frontrow.test",
        password: "password123",
      });
      expect(res1.status).toBe(201);
      expect(res1.body.user.role).toBe("user");
      userToken = res1.body.token;

      const res2 = await request(app).post("/api/auth/register").send({
        name: "Other Fan",
        email: "other@frontrow.test",
        password: "password123",
      });
      expect(res2.status).toBe(201);
      otherUserToken = res2.body.token;
    });

    it("rejects duplicate email registration", async () => {
      const res = await request(app).post("/api/auth/register").send({
        name: "Duplicate",
        email: "fan@frontrow.test",
        password: "password123",
      });
      expect(res.status).toBe(409);
    });

    it("logs in with valid credentials and rejects wrong password", async () => {
      const ok = await request(app).post("/api/auth/login").send({
        email: "fan@frontrow.test",
        password: "password123",
      });
      expect(ok.status).toBe(200);
      expect(ok.body.token).toBeTypeOf("string");

      const bad = await request(app).post("/api/auth/login").send({
        email: "fan@frontrow.test",
        password: "wrongpassword",
      });
      expect(bad.status).toBe(401);
    });

    it("lets a logged-in user update profile and change password", async () => {
      const prof = await request(app)
        .put("/api/auth/profile")
        .set("Authorization", `Bearer ${otherUserToken}`)
        .send({ name: "Updated Fan", phone: "+91 9876543210" });
      expect(prof.status).toBe(200);
      expect(prof.body.user.name).toBe("Updated Fan");
      expect(prof.body.user.phone).toBe("+91 9876543210");

      const wrongPass = await request(app)
        .post("/api/auth/change-password")
        .set("Authorization", `Bearer ${otherUserToken}`)
        .send({ currentPassword: "wrong", newPassword: "newpassword123" });
      expect(wrongPass.status).toBe(400);

      const okPass = await request(app)
        .post("/api/auth/change-password")
        .set("Authorization", `Bearer ${otherUserToken}`)
        .send({ currentPassword: "password123", newPassword: "newpassword123" });
      expect(okPass.status).toBe(200);

      const oldLogin = await request(app).post("/api/auth/login").send({
        email: "other@frontrow.test",
        password: "password123",
      });
      expect(oldLogin.status).toBe(401);

      const newLogin = await request(app).post("/api/auth/login").send({
        email: "other@frontrow.test",
        password: "newpassword123",
      });
      expect(newLogin.status).toBe(200);
    });
  });

  describe("Events (/api/events)", () => {
    it("blocks unauthenticated and non-admin event creation", async () => {
      const unauth = await request(app).post("/api/events").send({
        event_code: "NOPE-1",
        name: "Blocked",
        venue: "Arena",
        city: "Mumbai",
        category: "concert",
        starts_at: futureIso,
        ticket_price: 500,
        seats_available: 10,
      });
      expect(unauth.status).toBe(401);

      const nonAdmin = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${userToken}`)
        .send({
          event_code: "NOPE-2",
          name: "Blocked",
          venue: "Arena",
          city: "Mumbai",
          category: "concert",
          starts_at: futureIso,
          ticket_price: 500,
          seats_available: 10,
        });
      expect(nonAdmin.status).toBe(403);
    });

    it("lets admin create events and rejects duplicate event_code", async () => {
      const create1 = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          event_code: "NEON-2027",
          name: "Neon Nights Live",
          venue: "DY Patil Stadium",
          city: "Mumbai",
          category: "concert",
          starts_at: futureIso,
          ticket_price: 1200,
          seats_available: 5,
          description: "Live electronic night",
        });
      expect(create1.status).toBe(201);
      futureEventId = create1.body.id;

      const dup = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          event_code: "NEON-2027",
          name: "Duplicate Code Show",
          venue: "Wankhede",
          city: "Mumbai",
          category: "concert",
          starts_at: futureIso,
          ticket_price: 900,
          seats_available: 20,
        });
      expect(dup.status).toBe(409);

      const pastRes = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          event_code: "PAST-1",
          name: "Yesterday Show",
          venue: "Blue Frog",
          city: "Pune",
          category: "comedy",
          starts_at: pastIso,
          ticket_price: 400,
          seats_available: 25,
        });
      expect(pastRes.status).toBe(201);
      pastEventId = pastRes.body.id;
    });

    it("lists upcoming events only by default and supports search filters", async () => {
      const list = await request(app).get("/api/events");
      expect(list.status).toBe(200);
      expect(list.body.some((e: { id: string }) => e.id === futureEventId)).toBe(true);
      expect(list.body.some((e: { id: string }) => e.id === pastEventId)).toBe(false);

      const pastList = await request(app).get("/api/events/past");
      expect(pastList.status).toBe(200);
      expect(pastList.body.some((e: { id: string }) => e.id === pastEventId)).toBe(true);
      expect(pastList.body.some((e: { id: string }) => e.id === futureEventId)).toBe(false);

      const byCity = await request(app).get("/api/events/search?city=Mumbai&minPrice=1000&maxPrice=1500");
      expect(byCity.status).toBe(200);
      expect(byCity.body).toHaveLength(1);
      expect(byCity.body[0].event_code).toBe("NEON-2027");

      const empty = await request(app).get("/api/events/search?q=NonExistentShow");
      expect(empty.status).toBe(200);
      expect(empty.body).toHaveLength(0);
    });

    it("lets admin update an event", async () => {
      const res = await request(app)
        .put(`/api/events/${futureEventId}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ ticket_price: 1000, is_featured: true });
      expect(res.status).toBe(200);
      expect(res.body.ticket_price).toBe(1000);
      expect(res.body.is_featured).toBe(true);
    });
  });

  describe("Bookings & Seat Management (/api/events/:id/book, /api/bookings)", () => {
    it("rejects invalid ticket counts without changing seats", async () => {
      for (const badTickets of [0, -2, 1.5, 99]) {
        const res = await request(app)
          .post(`/api/events/${futureEventId}/book`)
          .set("Authorization", `Bearer ${userToken}`)
          .send({ tickets: badTickets });
        expect(res.status).toBe(400);
      }
      const ev = await request(app).get(`/api/events/${futureEventId}`);
      expect(ev.body.seats_available).toBe(5);
    });

    it("rejects booking a past event", async () => {
      const res = await request(app)
        .post(`/api/events/${pastEventId}/book`)
        .set("Authorization", `Bearer ${userToken}`)
        .send({ tickets: 1 });
      expect(res.status).toBe(400);
    });

    it("books tickets, applies 10% first-booking discount, and decrements seats", async () => {
      const res = await request(app)
        .post(`/api/events/${futureEventId}/book`)
        .set("Authorization", `Bearer ${userToken}`)
        .send({ tickets: 2 });
      expect(res.status).toBe(201);
      expect(res.body.tickets).toBe(2);
      expect(res.body.unit_price).toBe(1000);
      expect(res.body.discount_percent).toBe(10);
      expect(res.body.discount_amount).toBe(200);
      expect(res.body.total_price).toBe(1800);
      expect(res.body.status).toBe("confirmed");
      bookingId = res.body.id;

      const ev = await request(app).get(`/api/events/${futureEventId}`);
      expect(ev.body.seats_available).toBe(3);
    });

    it("lists logged-in user's bookings", async () => {
      const me = await request(app)
        .get("/api/bookings/me")
        .set("Authorization", `Bearer ${userToken}`);
      expect(me.status).toBe(200);
      expect(me.body).toHaveLength(1);
      expect(me.body[0].id).toBe(bookingId);
      expect(me.body[0].event.event_code).toBe("NEON-2027");
    });

    it("prevents cancelling another user's booking, allows owner cancel, and blocks double cancel", async () => {
      const forbidden = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set("Authorization", `Bearer ${otherUserToken}`);
      expect(forbidden.status).toBe(403);

      const ok = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set("Authorization", `Bearer ${userToken}`);
      expect(ok.status).toBe(200);
      expect(ok.body.status).toBe("cancelled");

      const ev = await request(app).get(`/api/events/${futureEventId}`);
      expect(ev.body.seats_available).toBe(5);

      const twice = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set("Authorization", `Bearer ${userToken}`);
      expect(twice.status).toBe(400);
    });

    it("lets admin add seats and rejects non-admin or invalid counts", async () => {
      const nonAdmin = await request(app)
        .post(`/api/events/${futureEventId}/add-seats`)
        .set("Authorization", `Bearer ${userToken}`)
        .send({ seats: 10 });
      expect(nonAdmin.status).toBe(403);

      const invalid = await request(app)
        .post(`/api/events/${futureEventId}/add-seats`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ seats: 0 });
      expect(invalid.status).toBe(400);

      const ok = await request(app)
        .post(`/api/events/${futureEventId}/add-seats`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ seats: 5 });
      expect(ok.status).toBe(200);
      expect(ok.body.seats_available).toBe(10);
    });

    it("prevents overselling under concurrent booking requests", async () => {
      // Create a 2-seat event
      const created = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          event_code: "RACE-2",
          name: "Intimate Jazz",
          venue: "Piano Man",
          city: "New Delhi",
          category: "concert",
          starts_at: futureIso,
          ticket_price: 750,
          seats_available: 2,
        });
      expect(created.status).toBe(201);
      const raceId = created.body.id as string;

      // Fire 5 simultaneous requests for 1 seat each
      const results = await Promise.all(
        Array.from({ length: 5 }).map(() =>
          request(app)
            .post(`/api/events/${raceId}/book`)
            .set("Authorization", `Bearer ${userToken}`)
            .send({ tickets: 1 }),
        ),
      );

      const succeeded = results.filter((r) => r.status === 201);
      const failed = results.filter((r) => r.status === 400 || r.status === 409);
      expect(succeeded).toHaveLength(2);
      expect(failed).toHaveLength(3);
      expect(succeeded[0].body.discount_percent).toBe(0);
      expect(succeeded[0].body.total_price).toBe(750);

      const after = await request(app).get(`/api/events/${raceId}`);
      expect(after.body.seats_available).toBe(0);
    });

    it("lets admin view event attendees and blocks non-admin", async () => {
      const forbidden = await request(app)
        .get(`/api/events/${futureEventId}/bookings`)
        .set("Authorization", `Bearer ${userToken}`);
      expect(forbidden.status).toBe(403);

      const ok = await request(app)
        .get(`/api/events/${futureEventId}/bookings`)
        .set("Authorization", `Bearer ${adminToken}`);
      expect(ok.status).toBe(200);
      expect(ok.body.length).toBeGreaterThanOrEqual(1);
      expect(ok.body[0].user_email).toBe("fan@frontrow.test");
    });

    it("exposes OpenAPI spec at /api/docs.json", async () => {
      const res = await request(app).get("/api/docs.json");
      expect(res.status).toBe(200);
      expect(res.body.openapi).toBe("3.0.3");
      expect(res.body.paths["/api/events/{id}/book"]).toBeDefined();
    });

    it("lets admin delete an event", async () => {
      const res = await request(app)
        .delete(`/api/events/${pastEventId}`)
        .set("Authorization", `Bearer ${adminToken}`);
      expect(res.status).toBe(204);
    });
  });
});

