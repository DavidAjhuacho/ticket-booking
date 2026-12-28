// 1. Import the Express library
import express from "express";
import mongoose from "mongoose";
import Event from "./models/Event.js";
// 2. Create the server (still off)
const app = express();

// 3. Choose the port number
const PORT = process.env.PORT || 3001;

// 4. Convert incoming JSON into a JavaScript object
app.use(express.json());

// Temporary storage, we will replace it with MongoDB later
const events = [
  { id: 1, name: "Rock Concert", date: "2027-02-10", totalSeats: 100 },
  { id: 2, name: "Movie Night", date: "2027-02-15", totalSeats: 50 },
   { id: 3, name: "Theather Night", date: "2027-02-15", totalSeats: 502 },
];


//ENDPOINTS: health, events

// 5. When someone visits /health, run this function
app.get("/health", (req, res) => {
  // 6. Send this answer back
  res.json({ service: "event-service", status: "ok" });
});

/*
app.get("/events", (req, res) => {
  // 6. Send this answer back
  res.json(events);
});
*/

// Return all the events
app.get("/events", async (req, res) => {
  const events = await Event.find();
  res.json(events);
});

// Create a new event
/*
app.post("/events", (req, res) => {
  if (!req.body.name || !req.body.date || !req.body.totalSeats) {
    return res.status(400).json({ error: "name, date and totalSeats are required" });
  }
  const newEvent = {
    id: events.length + 1,
    name: req.body.name,
    date:  req.body.date,
    totalSeats:  req.body.totalSeats,
  };
  events.push(newEvent);
  res.status(201).json(newEvent);
});
*/

// Create a new event
app.post("/events", async (req, res) => {
  // keep your validation "if" here
  // Reject the request if any field is missing
  if (!req.body.name || !req.body.date || !req.body.totalSeats) {
    return res.status(400).json({ error: "name, date and totalSeats are required" });
  }
  const newEvent = await Event.create({
    name: req.body.name,
    date: req.body.date,
    totalSeats: req.body.totalSeats,
  });

  res.status(201).json(newEvent);
});

// Consulta: "busca el evento con este id" (como buscar una clave en un map)
// ":id" es un hueco: Express lo llena con lo que venga después de /events/
app.get("/events/:id", async (req, res) => {

  // Entrada inválida: el texto ni siquiera tiene forma de id
  // 400 significa "tus datos están mal"
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid event id" });
  }

  // req.params.id es el id que vino en la URL (tu entrada)
  // findById lo busca en MongoDB (como el find de un map)
  // await espera la respuesta, porque MongoDB es otro programa
  const event = await Event.findById(req.params.id);

  // No lo encontró: event vale null (como cuando find te da end())
  if (!event) {
    // 404 significa "no existe"
    // El return corta aquí, así que lo de abajo no se ejecuta
    return res.status(404).json({ error: "Event not found" });
  }

  // Lo encontró: envía el evento (tu cout)
  res.json(event);
});

// Connect to the database before accepting requests
const MONGO_URL = process.env.MONGO_URL || "mongodb://127.0.0.1:27017/event-service";
await mongoose.connect(MONGO_URL);
console.log("Connected to MongoDB");

// 7. Turn the server on and wait for requests
app.listen(PORT, () => {
  // 8. Runs once, when the server is ready
  console.log(`Event service running on port ${PORT}`);
});