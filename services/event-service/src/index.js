import express from "express";

const app = express();
const PORT = process.env.PORT || 3001;

// Parse JSON request bodies
app.use(express.json());

// Lets other tools check that the service is alive
app.get("/health", (req, res) => {
  res.json({ service: "event-service", status: "ok" });
});

app.listen(PORT, () => {
  console.log(`Event service running on port ${PORT}`);
});