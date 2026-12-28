import express from "express";
// Trae Mongoose y tu modelo de reservas
import mongoose from "mongoose";
import Booking from "./models/Booking.js";

// Trae la librería que habla con RabbitMQ
import amqp from "amqplib";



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
   // Se declara afuera para poder usarla después del try
  let response;
  try {
    // Le pide a Event que aparte los asientos y espera
    response = await fetch(`${EVENT_SERVICE_URL}/events/${eventId}/reserve`, {
      method: "POST",                                  // quiere cambiar algo, no solo consultar
      headers: { "Content-Type": "application/json" }, // avisa que los datos van en JSON
      body: JSON.stringify({ seats: seats }),          // la entrada: cuántos asientos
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
  // Convierte la respuesta en un objeto
  const event = await response.json();
  //
// Guarda la reserva (como un push_back) y espera
  const booking = await Booking.create({
    eventId: eventId,
    eventName: event.name,
    seats: seats,
  });
    // El mensaje: qué reserva hay que cobrar
  const message = { bookingId: booking._id, seats: booking.seats };

  // push a la cola "payments"
  // JSON.stringify lo vuelve texto y Buffer.from lo vuelve bytes, que es lo que viaja
  channel.sendToQueue("payments", Buffer.from(JSON.stringify(message)), { persistent: true });
  // Responde con la reserva guardada
  res.status(201).json(booking);
});


// Devuelve todas las reservas
app.get("/bookings", async (req, res) => {
  // Pide todas las reservas a la base de datos
  const bookings = await Booking.find();
  res.json(bookings);
});




// Se conecta a su propia base de datos
const MONGO_URL = process.env.MONGO_URL || "mongodb://127.0.0.1:27017/booking-service";
await mongoose.connect(MONGO_URL);
console.log("Connected to MongoDB");


// Se conecta a RabbitMQ, el programa que guarda las colas
const RABBITMQ_URL = process.env.RABBITMQ_URL || "amqp://127.0.0.1";
const connection = await amqp.connect(RABBITMQ_URL);

// El canal es por donde se mandan y reciben los mensajes
const channel = await connection.createChannel();

// Crea la cola "payments" si no existe (como declarar una queue)
await channel.assertQueue("payments", { durable: true });
console.log("Connected to RabbitMQ");

// Escucha los veredictos de Payment
await channel.assertQueue("payment-results", { durable: true });
await channel.consume("payment-results", async (message) => {
  const result = JSON.parse(message.content.toString());

  // Elige el nuevo estado según el veredicto
  const status = result.approved ? "CONFIRMED" : "CANCELLED";

  // Busca la reserva por su id y le cambia el estado
  await Booking.findByIdAndUpdate(result.bookingId, { status: status });
  console.log(`Booking ${result.bookingId}: ${status}`);

  // Ya lo procesé: se borra de la cola
  channel.ack(message);
});

// Enciende el servidor y espera consultas
app.listen(PORT, () => {
  // Muestra un link para abrirlo con Ctrl + clic
  console.log(`Booking service is running on http://localhost:${PORT}/health`);
});