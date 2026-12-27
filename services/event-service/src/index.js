// 1. Import the Express library
import express from "express";

// 2. Create the server (still off)
const app = express();

// 3. Choose the port number
const PORT = process.env.PORT || 3001;

// 4. Convert incoming JSON into a JavaScript object
app.use(express.json());

// 5. When someone visits /health, run this function
app.get("/health", (req, res) => {
  // 6. Send this answer back
  res.json({ service: "event-service", status: "ok" });
});

// 7. Turn the server on and wait for requests
app.listen(PORT, () => {
  // 8. Runs once, when the server is ready
  console.log(`Event service running on port ${PORT}`);
});