
<p align="center">
  <img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" />
</p>

# PlaySpot Backend — Sports Establishment Reservation API

## Overview

PlaySpot is a backend API for managing sports establishments, bookable units (courts, fields), time slots, and reservations. Built with NestJS 11, TypeORM, and Supabase Auth, it enables:

- Multi-establishment management
- CRUD for bookable units and time slots
- Availability search and booking engine
- JWT-based authentication (Supabase)
- Robust validation, rate limiting, and OpenAPI docs

## Features

- **Establishments:** CRUD, ownership, address, city
- **Bookable Units:** CRUD, sport type, description, calendar
- **Time Slots:** Weekly templates, slot management
- **Reservations:** Availability search, booking, cancellation, double-booking prevention
- **Authentication:** Supabase JWT validation, no password storage
- **Domain Events:** Reservation/establishment events
- **Rate Limiting:** Configurable via env
- **Swagger Docs:** `/api/docs`

## Directory Structure

See [docs/Implementation plan.md](docs/Implementation%20plan.md) for full structure.

## Getting Started

### 1. Clone & Install

```bash
git clone <repo-url>
cd play-spot
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
# Edit .env with your DB and Supabase keys
```

### 3. Run Migrations

Generate and run TypeORM migrations to set up the schema:

```bash
npm run migration:generate -- -n InitialSchema
npm run migration:run
```

### 4. Start the App

```bash
# Development
npm run start:dev

# Production
npm run build
npm run start:prod
```

### 5. API Documentation

Visit [http://localhost:3000/api/docs](http://localhost:3000/api/docs) for Swagger/OpenAPI docs.

### 6. Running Tests

```bash
# Unit tests
npm run test

# E2E tests
npm run test:e2e

# Coverage
npm run test:cov
```

## Core Entities

**Establishment** — Sports venue, owned by a user
**BookableUnit** — Court/field, belongs to establishment
**TimeSlot** — Weekly slot template for units
**Reservation** — Booking by user for slots
**ReservationSlot** — Slot instance for a reservation

## Authentication

- Uses Supabase JWTs for authentication
- Backend validates tokens, never stores passwords
- Protect routes with `JwtAuthGuard` and `@CurrentUser()` decorator

## Contributing

See [docs/PLAN.md](docs/PLAN.md) for development roadmap and guidelines.

## License

MIT License
