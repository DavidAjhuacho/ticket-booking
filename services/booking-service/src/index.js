import express from "express";
import mongoose from "mongoose";
import amqp from "amqplib";
import Booking from "./models/Booking.js";

// Crea el servidor, todavía apagado
const app = express();

// Configuración: puerto y direcciones de los otros programas
const PORT = process.env.PORT || 3002;
const EVENT_SERVICE_URL = process.env.EVENT_SERVICE_URL || "http://localhost:3001";
const MONGO_URL = process.env.MONGO_URL || "mongodb://127.0.0.1:27017/booking-service";
const RABBITMQ_URL = process.env.RABBITMQ_URL || "amqp://127.0.0.1";

// Nombres de las colas: una de ida y otra de vuelta
const PAYMENTS_QUEUE = "payments";
const RESULTS_QUEUE = "payment-results";

// Traduce los datos que llegan en JSON
app.use(express.json());

// Responde "estoy vivo"
app.get("/health", (req, res) => {
  res.json({ service: "booking-service", status: "ok" });
});

// Devuelve todas las reservas
app.get("/bookings", async (req, res) => {
  const bookings = await Booking.find();
  res.json(bookings);
});

// Crea una reserva
app.post("/bookings", async (req, res) => {
  const eventId = req.body.eventId;
  const seats = req.body.seats;

  // Entrada inválida: falta algún dato
  if (!eventId || !seats) {
    return res.status(400).json({ error: "eventId and seats are required" });
  }

  // Le pide a Event que aparte los asientos
  let response;
  try {
    response = await fetch(`${EVENT_SERVICE_URL}/events/${eventId}/reserve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ seats: seats }),
    });
  } catch (error) {
    // No contestó: está apagado o no hay conexión
    return res.status(503).json({ error: "Event service is unavailable" });
  }

  // Event dijo que no: le pasa ese mismo error al usuario
  if (!response.ok) {
    const problem = await response.json();
    return res.status(response.status).json(problem);
  }

  // Guarda la reserva, que empieza como PENDING
  const event = await response.json();
  const booking = await Booking.create({
    eventId: eventId,
    eventName: event.name,
    seats: seats,
  });

  // push a la cola: "cobra esta reserva"
  const message = { bookingId: booking._id, seats: booking.seats };
  channel.sendToQueue(PAYMENTS_QUEUE, Buffer.from(JSON.stringify(message)), { persistent: true });

  // Responde sin esperar el pago
  res.status(201).json(booking);
});

// Se conecta a su propia base de datos
await mongoose.connect(MONGO_URL);
console.log("Connected to MongoDB");

// Se conecta a RabbitMQ y crea las colas si no existen
const connection = await amqp.connect(RABBITMQ_URL);
const channel = await connection.createChannel();
await channel.assertQueue(PAYMENTS_QUEUE, { durable: true });
await channel.assertQueue(RESULTS_QUEUE, { durable: true });
console.log("Connected to RabbitMQ");

// Escucha los veredictos de Payment
await channel.consume(RESULTS_QUEUE, async (message) => {
  const result = JSON.parse(message.content.toString());
  const status = result.approved ? "CONFIRMED" : "CANCELLED";

  // Cambia el estado de la reserva
  const booking = await Booking.findByIdAndUpdate(result.bookingId, { status: status });

  // Pago rechazado: devuelve los asientos
  if (booking && !result.approved) {
    await fetch(`${EVENT_SERVICE_URL}/events/${booking.eventId}/release`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ seats: booking.seats }),
    });
  }

  console.log(`Booking ${result.bookingId}: ${status}`);

  // Ya lo procesé: se borra de la cola
  channel.ack(message);
});

// Enciende el servidor y espera consultas
app.listen(PORT, () => {
  console.log(`Booking service is running on http://localhost:${PORT}/health`);
});