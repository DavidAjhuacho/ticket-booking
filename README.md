# Ticket Booking

A ticket booking backend built with microservices. It reserves seats, processes payments asynchronously and gives the seats back when a payment fails.

I built it to practice microservices patterns with Node.js.

## Architecture

```mermaid
flowchart LR
    Client -->|POST /bookings| Booking[Booking Service]
    Booking -->|reserve / release seats| Event[Event Service]
    Booking -->|payments queue| Payment[Payment Service]
    Payment -->|payment-results queue| Booking
    Event --- EventDB[(MongoDB: event-service)]
    Booking --- BookingDB[(MongoDB: booking-service)]
```

| Service | Port | Responsibility |
|---|---|---|
| Event Service | 3001 | Events and available seats |
| Booking Service | 3002 | Bookings and their status |
| Payment Service | - | Simulated payments, 70% are approved |

## How a booking works

1. Booking Service asks Event Service to reserve the seats.
2. The booking is saved as `PENDING` and sent to the `payments` queue.
3. Payment Service processes it and publishes the result.
4. The booking becomes `CONFIRMED`, or `CANCELLED` and its seats are released.

## Patterns used

- **Saga:** a rejected payment triggers a compensating action that releases the seats.
- **Database per service:** each service only reads its own data.
- **Asynchronous messaging:** RabbitMQ keeps the messages if Payment Service is down.
- **Atomic updates:** seats are checked and reserved in one operation, so they cannot be oversold.

## Tech stack

Node.js, Express, MongoDB, Mongoose, RabbitMQ, Docker

## How to run

Start MongoDB and RabbitMQ:

```bash
docker run -d --name event-mongo -p 127.0.0.1:27017:27017 -v event-mongo-data:/data/db mongo:8
docker run -d --name rabbitmq -p 127.0.0.1:5672:5672 -p 127.0.0.1:15672:15672 rabbitmq:4-management
```

Then, in a separate terminal for each service (`event-service`, `booking-service`, `payment-service`):

```bash
cd services/event-service
npm install
npm run dev
```

## API

| Method | URL | Description |
|---|---|---|
| GET | `:3001/events` | List events |
| GET | `:3001/events/:id` | Get one event |
| POST | `:3001/events` | Create an event: `name`, `date`, `totalSeats` |
| GET | `:3002/bookings` | List bookings |
| POST | `:3002/bookings` | Create a booking: `eventId`, `seats` |

## Next steps

- Run everything with Docker Compose
- Add an API gateway
- Add automated tests
- Recover seats if Booking Service stops between reserving and saving

## Author

David Ajhuacho - [GitHub](https://github.com/DavidAjhuacho)