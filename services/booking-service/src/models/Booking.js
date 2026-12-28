import mongoose from "mongoose";

// Los campos de una reserva, como un struct
const bookingSchema = new mongoose.Schema({
  eventId: { type: String, required: true },
  eventName: { type: String, required: true },
  seats: { type: Number, required: true },
  // Si no se indica, empieza como PENDING
  status: { type: String, default: "PENDING" },
});

export default mongoose.model("Booking", bookingSchema);