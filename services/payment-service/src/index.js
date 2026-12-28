import amqp from "amqplib";

// Nombre de la cola: el mismo donde Booking hace push
const PAYMENTS_QUEUE = "payments";
const RESULTS_QUEUE = "payment-results";
// Se conecta a RabbitMQ
const RABBITMQ_URL = process.env.RABBITMQ_URL || "amqp://127.0.0.1";
const connection = await amqp.connect(RABBITMQ_URL);
const channel = await connection.createChannel();

// Crea la cola si todavía no existe
await channel.assertQueue(PAYMENTS_QUEUE, { durable: true });
await channel.assertQueue(RESULTS_QUEUE, { durable: true });
// Toma un solo mensaje a la vez
await channel.prefetch(1);

// Cada vez que hay un mensaje, hace pop y ejecuta esta función
await channel.consume(PAYMENTS_QUEUE, async (message) => {
  // Convierte los bytes otra vez en un objeto
  const payment = JSON.parse(message.content.toString());

  // Simula que el banco tarda 2 segundos
  await new Promise((resolve) => setTimeout(resolve, 2000));

  // Simula el resultado: 70% de los pagos se aprueban
  const approved = Math.random() < 0.7;
  console.log(`Booking ${payment.bookingId}: ${approved ? "APPROVED" : "REJECTED"}`);

    // push del veredicto en la cola de vuelta
  const result = { bookingId: payment.bookingId, approved: approved };
  channel.sendToQueue(RESULTS_QUEUE, Buffer.from(JSON.stringify(result)), { persistent: true });
  // Avisa "ya lo procesé": recién aquí se borra de la cola
  channel.ack(message);
});

console.log("Payment service is waiting for messages");