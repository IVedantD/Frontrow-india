import mongoose, { Schema, type InferSchemaType } from "mongoose";

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, default: "", trim: true },
    password_hash: { type: String, required: true },
    role: { type: String, enum: ["user", "admin"], default: "user", required: true },
    created_at: { type: String, default: () => new Date().toISOString() },
  },
  { versionKey: false },
);

const eventSchema = new Schema(
  {
    event_code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    venue: { type: String, required: true, trim: true },
    city: { type: String, default: "", trim: true },
    category: {
      type: String,
      enum: ["concert", "conference", "sports", "theatre", "comedy", "festival"],
      required: true,
    },
    starts_at: { type: String, required: true },
    ticket_price: { type: Number, required: true, min: 0 },
    seats_available: { type: Number, required: true, min: 0 },
    description: { type: String, default: "" },
    image_url: { type: String, default: null },
    is_featured: { type: Boolean, default: false },
    created_at: { type: String, default: () => new Date().toISOString() },
    updated_at: { type: String, default: () => new Date().toISOString() },
  },
  { versionKey: false },
);

eventSchema.index({ starts_at: 1 });
eventSchema.index({ category: 1 });
eventSchema.index({ city: 1 });

const bookingSchema = new Schema(
  {
    user_id: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    event_id: { type: Schema.Types.ObjectId, ref: "Event", required: true, index: true },
    tickets: { type: Number, required: true, min: 1 },
    unit_price: { type: Number, required: true, min: 0 },
    total_price: { type: Number, required: true, min: 0 },
    discount_percent: { type: Number, default: 0, min: 0, max: 100 },
    discount_amount: { type: Number, default: 0, min: 0 },
    booked_at: { type: String, default: () => new Date().toISOString() },
    status: { type: String, enum: ["confirmed", "cancelled"], default: "confirmed", required: true },
    cancelled_at: { type: String, default: null },
    refund_status: { type: String, enum: ["pending", "refunded"], default: null },
    refund_amount: { type: Number, default: null },
  },
  { versionKey: false },
);

export type UserDoc = InferSchemaType<typeof userSchema> & { _id: mongoose.Types.ObjectId };
export type EventDoc = InferSchemaType<typeof eventSchema> & { _id: mongoose.Types.ObjectId };
export type BookingDoc = InferSchemaType<typeof bookingSchema> & { _id: mongoose.Types.ObjectId };

export const UserModel = mongoose.models.User || mongoose.model("User", userSchema);
export const EventModel = mongoose.models.Event || mongoose.model("Event", eventSchema);
export const BookingModel = mongoose.models.Booking || mongoose.model("Booking", bookingSchema);

