export type UserRole = "user" | "admin";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export type EventCategory =
  | "concert"
  | "conference"
  | "sports"
  | "theatre"
  | "comedy"
  | "festival";

export interface EventRow {
  id: string;
  event_code: string;
  name: string;
  venue: string;
  city: string;
  category: EventCategory;
  starts_at: string;
  ticket_price: number;
  seats_available: number;
  description: string | null;
  image_url: string | null;
  is_featured?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface BookingRow {
  id: string;
  user_id: string;
  event_id: string;
  tickets: number;
  unit_price: number;
  total_price: number;
  booked_at: string;
  status: "confirmed" | "cancelled";
  discount_percent?: number;
  discount_amount?: number;
  cancelled_at?: string | null;
  refund_status?: "pending" | "refunded" | null;
  refund_amount?: number | null;
}

export interface BookingWithEvent extends BookingRow {
  event: EventRow | null;
}

export interface EventAttendeeBooking {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  tickets: number;
  unit_price: number;
  total_price: number;
  discount_percent: number;
  booked_at: string;
  status: "confirmed" | "cancelled";
}

