import express from "express";
import mongoose from "mongoose";
import Event from "./models/Event.js";

// Crea el servidor, todavía apagado
const app = express();

// Elige el puerto: el configurado o, si no hay, el 3001
const PORT = process.env.PORT || 3001;

// Traduce los datos que llegan en JSON
app.use(express.json());

// Responde "estoy vivo"
app.get("/health", (req, res) => {
  res.json({ service: "event-service", status: "ok" });
});

// Devuelve todos los eventos
app.get("/events", async (req, res) => {
  const events = await Event.find();
  res.json(events);
});

// Crea un evento
app.post("/events", async (req, res) => {
  // Entrada inválida: falta algún dato
  if (!req.body.name || !req.body.date || !req.body.totalSeats) {
    return res.status(400).json({ error: "name, date and totalSeats are required" });
  }

  const newEvent = await Event.create({
    name: req.body.name,
    date: req.body.date,
    totalSeats: req.body.totalSeats,
    availableSeats: req.body.totalSeats, // Al inicio están todos libres
  });

  res.status(201).json(newEvent);
});

// Devuelve un evento por su id
app.get("/events/:id", async (req, res) => {
  // Entrada inválida: el texto no tiene forma de id
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid event id" });
  }

  const event = await Event.findById(req.params.id);

  // No existe
  if (!event) {
    return res.status(404).json({ error: "Event not found" });
  }

  res.json(event);
});

// Aparta asientos de un evento
app.post("/events/:id/reserve", async (req, res) => {
  const seats = req.body.seats;

  // Entrada inválida: id mal escrito, o asientos que no son un entero positivo
  if (!mongoose.isValidObjectId(req.params.id) || !Number.isInteger(seats) || seats <= 0) {
    return res.status(400).json({ error: "Invalid event id or seats" });
  }

  // Revisa que alcancen y resta en un solo paso, para no vender de más
  // si llegan dos personas a la vez ($gte es >= y $inc es +=)
  const event = await Event.findOneAndUpdate(
    { _id: req.params.id, availableSeats: { $gte: seats } },
    { $inc: { availableSeats: -seats } },
    { returnDocument: "after" }
  );

  // No alcanzan los asientos o el evento no existe
  if (!event) {
    return res.status(409).json({ error: "Not enough seats" });
  }

  res.json(event);
});

// Devuelve asientos cuando el pago falla
app.post("/events/:id/release", async (req, res) => {
  const seats = req.body.seats;

  // Entrada inválida: igual que en /reserve
  if (!mongoose.isValidObjectId(req.params.id) || !Number.isInteger(seats) || seats <= 0) {
    return res.status(400).json({ error: "Invalid event id or seats" });
  }

  const event = await Event.findByIdAndUpdate(
    req.params.id,
    { $inc: { availableSeats: seats } },
    { returnDocument: "after" }
  );

  // No existe
  if (!event) {
    return res.status(404).json({ error: "Event not found" });
  }

  res.json(event);
});

// Se conecta a su propia base de datos antes de atender
const MONGO_URL = process.env.MONGO_URL || "mongodb://127.0.0.1:27017/event-service";
await mongoose.connect(MONGO_URL);
console.log("Connected to MongoDB");

// Enciende el servidor y espera consultas
app.listen(PORT, () => {
  // Muestra un link para abrirlo con Ctrl + clic
  console.log(`Event service is running on http://localhost:${PORT}/health`);
});