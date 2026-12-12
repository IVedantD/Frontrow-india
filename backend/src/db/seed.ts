import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import type { DbInstance } from "./database.js";
import { EventsService, type CreateEventInput } from "../services/eventsService.js";

const daysFromNow = (days: number, hour = 19) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 30, 0, 0);
  return d.toISOString();
};

const SAMPLE_EVENTS: CreateEventInput[] = [
  {
    event_code: "ARJ-MUM-01",
    name: "Arijit Singh: Symphony Under the Stars",
    venue: "Jio World Garden, BKC",
    city: "Mumbai",
    category: "concert",
    starts_at: daysFromNow(6, 19),
    ticket_price: 2499,
    seats_available: 18,
    image_url: "/images/concert.jpg",
    description: "An open-air orchestral evening featuring timeless Bollywood & indie classics.",
  },
  {
    event_code: "MUM-COM-07",
    name: "Anubhav Singh Bassi: Kisi Ko Batana Mat",
    venue: "Shanmukhananda Hall",
    city: "Mumbai",
    category: "comedy",
    starts_at: daysFromNow(11, 20),
    ticket_price: 1299,
    seats_available: 34,
    image_url: "/images/comedy-bassi.jpg",
    description: "Hilarious real-life stories and sharp observational stand-up live in Mumbai.",
  },
  {
    event_code: "IPL-BLR-02",
    name: "Bengaluru T20 Night Clash",
    venue: "M. Chinnaswamy Stadium",
    city: "Bengaluru",
    category: "sports",
    starts_at: daysFromNow(10, 19),
    ticket_price: 1500,
    seats_available: 42,
    image_url: "/images/sports.jpg",
    description: "Floodlights, electric crowd, and high-voltage T20 cricket action.",
  },
  {
    event_code: "BLR-CNF-08",
    name: "AI & Systems Builders Conf",
    venue: "Bangalore International Centre",
    city: "Bengaluru",
    category: "conference",
    starts_at: daysFromNow(16, 10),
    ticket_price: 799,
    seats_available: 95,
    image_url: "/images/conference.jpg",
    description: "Deep-dive engineering talks on distributed systems, LLM agents, and scale.",
  },
  {
    event_code: "ZAK-DEL-03",
    name: "Zakir Khan Live: Papa Yaar",
    venue: "Siri Fort Auditorium",
    city: "New Delhi",
    category: "comedy",
    starts_at: daysFromNow(3, 20),
    ticket_price: 999,
    seats_available: 9,
    image_url: "/images/comedy.jpg",
    description: "Brand-new storytelling hour packed with nostalgia, wit, and heart.",
  },
  {
    event_code: "DEL-FST-09",
    name: "Dilli Haat Winter Folk & Food Fest",
    venue: "JLN Stadium Grounds",
    city: "New Delhi",
    category: "festival",
    starts_at: daysFromNow(8, 17),
    ticket_price: 399,
    seats_available: 140,
    image_url: "/images/festival-delhi.jpg",
    description: "Three days of indie folk bands, regional street food, and night bazaar lights.",
  },
  {
    event_code: "MAC-HYD-04",
    name: "Macbeth: The Stage Revival",
    venue: "Shilpakala Vedika",
    city: "Hyderabad",
    category: "theatre",
    starts_at: daysFromNow(14, 18),
    ticket_price: 450,
    seats_available: 120,
    image_url: "/images/theatre.jpg",
    description: "A bold contemporary Indian staging of Shakespeare's darkest tragedy.",
  },
  {
    event_code: "HYD-CON-10",
    name: "Prateek Kuhad: Silhouettes Tour",
    venue: "Hitex Exhibition Centre",
    city: "Hyderabad",
    category: "concert",
    starts_at: daysFromNow(19, 19),
    ticket_price: 1799,
    seats_available: 64,
    image_url: "/images/concert-indie.jpg",
    description: "Intimate acoustic melodies and full-band indie anthems under the night sky.",
  },
  {
    event_code: "DEV-PUN-05",
    name: "Full-Stack India Summit 2027",
    venue: "JW Marriott Senapati Bapat",
    city: "Pune",
    category: "conference",
    starts_at: daysFromNow(21, 9),
    ticket_price: 0,
    seats_available: 160,
    image_url: "/images/conference-pune.jpg",
    description: "Community-driven engineering conference on distributed systems, AI, and web craft.",
  },
  {
    event_code: "PUN-CON-11",
    name: "NH7 Weekender: Pune Edition",
    venue: "Mahalaxmi Lawns",
    city: "Pune",
    category: "festival",
    starts_at: daysFromNow(25, 16),
    ticket_price: 2199,
    seats_available: 75,
    image_url: "/images/festival-pune.jpg",
    description: "Multi-stage indie, rock, and electronic music festival returning to Pune.",
  },
  {
    event_code: "KOL-THT-12",
    name: "Rabindra Sangeet & Classical Stage",
    venue: "Nazrul Mancha",
    city: "Kolkata",
    category: "theatre",
    starts_at: daysFromNow(7, 18),
    ticket_price: 499,
    seats_available: 55,
    image_url: "/images/theatre.jpg",
    description: "An evocative evening of Bengali theatre, poetry, and live classical ensemble.",
  },
  {
    event_code: "KOL-SPT-13",
    name: "Kolkata Derby: Mohun Bagan vs East Bengal",
    venue: "Salt Lake Stadium",
    city: "Kolkata",
    category: "sports",
    starts_at: daysFromNow(12, 19),
    ticket_price: 600,
    seats_available: 110,
    image_url: "/images/sports-football.jpg",
    description: "India's fiercest football rivalry live under the Salt Lake floodlights.",
  },
  {
    event_code: "SUN-GOA-06",
    name: "Sunset Soundwave Festival",
    venue: "Vagator Hilltop",
    city: "Goa",
    category: "festival",
    starts_at: daysFromNow(28, 16),
    ticket_price: 3200,
    seats_available: 85,
    image_url: "/images/festival.jpg",
    description: "Three stages of live electronica, indie bands, and coastal sunset vibes.",
  },
  {
    event_code: "ONL-CNF-14",
    name: "Design Systems & React 19 Workshop",
    venue: "Live Stream (HD)",
    city: "Online",
    category: "conference",
    starts_at: daysFromNow(5, 11),
    ticket_price: 0,
    seats_available: 300,
    image_url: "/images/conference-online.jpg",
    description: "Hands-on interactive online masterclass on modern React & Tailwind architecture.",
  },
  {
    event_code: "ONL-COM-15",
    name: "Late Night Crowdwork Special",
    venue: "Encore Live Room",
    city: "Online",
    category: "comedy",
    starts_at: daysFromNow(9, 21),
    ticket_price: 249,
    seats_available: 200,
    image_url: "/images/comedy.jpg",
    description: "Interactive live-streamed comedy night from anywhere in India.",
  },
];

export function seedDatabase(db: DbInstance): void {
  const checkUser = db.prepare("SELECT id FROM users WHERE email = ?");
  const insertUser = db.prepare(
    "INSERT INTO users (id, name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?)",
  );
  const now = new Date().toISOString();

  const demoUsers = [
    { name: "Encore Admin", email: "admin@encore.events", pass: "Admin@123", role: "admin" },
    { name: "Demo Fan", email: "user@encore.events", pass: "User@123", role: "user" },
  ] as const;

  for (const u of demoUsers) {
    if (!checkUser.get(u.email)) {
      insertUser.run(
        crypto.randomUUID(),
        u.name,
        u.email,
        bcrypt.hashSync(u.pass, 10),
        u.role,
        now,
      );
    }
  }

  const events = new EventsService(db);
  const check = db.prepare("SELECT id, image_url FROM events WHERE event_code = ?");
  const patchImage = db.prepare("UPDATE events SET image_url = ? WHERE id = ?");
  for (const item of SAMPLE_EVENTS) {
    const existing = check.get(item.event_code) as { id: string; image_url: string | null } | undefined;
    if (!existing) {
      events.create(item);
    } else if (!existing.image_url && item.image_url) {
      patchImage.run(item.image_url, existing.id);
    }
  }
}
