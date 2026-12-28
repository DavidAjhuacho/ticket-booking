import express from "express";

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

// Enciende el servidor y espera consultas
app.listen(PORT, () => {
  // Muestra un link para abrirlo con Ctrl + clic
  console.log(`Booking service is running on http://localhost:${PORT}/health`);
});