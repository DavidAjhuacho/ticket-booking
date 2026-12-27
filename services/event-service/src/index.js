// 1. Import the Express library
import express from "express";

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

app.get("/events", (req, res) => {
  // 6. Send this answer back
  res.json(events);
});

// 7. Turn the server on and wait for requests
app.listen(PORT, () => {
  // 8. Runs once, when the server is ready
  console.log(`Event service running on port ${PORT}`);
});