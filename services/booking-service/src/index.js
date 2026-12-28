import express from "express";
// Trae Mongoose y tu modelo de reservas
import mongoose from "mongoose";
import Booking from "./models/Booking.js";

// Crea el servidor, todavía apagado
const app = express();

// Elige el puerto: el configurado o, si no hay, el 3002
const PORT = process.env.PORT || 3002;

// Traduce los datos que llegan en JSON
app.use(express.json());

// Responde "estoy vivo"
app.get("/health", (req, res) => {
  res.json({ service: "booking-service", status: "ok" });
});


// Dirección del otro microservicio
const EVENT_SERVICE_URL = process.env.EVENT_SERVICE_URL || "http://localhost:3001";

// Crea una reserva
app.post("/bookings", async (req, res) => {
  // Saca los dos datos de la entrada
  const eventId = req.body.eventId;
  const seats = req.body.seats;
  // Entrada inválida: falta algún dato
  if (!eventId || !seats) {
    return res.status(400).json({ error: "eventId and seats are required" });
  }

  // Le pregunta a Event Service(El otro servicio) por ese evento y espera
    // Se declara afuera para poder usarla después del try
  let response;
  try {
    // Le pregunta a Event Service y espera
    response = await fetch(`${EVENT_SERVICE_URL}/events/${eventId}`);
  } catch (error) {
    // No contestó: está apagado o no hay conexión
    return res.status(503).json({ error: "Event service is unavailable" });
  }
  // ok es falso si respondió un error, como 400 o 404
  if (!response.ok) {
    return res.status(404).json({ error: "Event not found" });
  }
  // Convierte la respuesta en un objeto
  const event = await response.json();
  //
// Guarda la reserva (como un push_back) y espera
  const booking = await Booking.create({
    eventId: eventId,
    eventName: event.name,
    seats: seats,
  });

  // Responde con la reserva guardada
  res.status(201).json(booking);
});


// Se conecta a su propia base de datos
const MONGO_URL = process.env.MONGO_URL || "mongodb://127.0.0.1:27017/booking-service";
await mongoose.connect(MONGO_URL);
console.log("Connected to MongoDB");

// Enciende el servidor y espera consultas
app.listen(PORT, () => {
  // Muestra un link para abrirlo con Ctrl + clic
  console.log(`Booking service is running on http://localhost:${PORT}/health`);
});