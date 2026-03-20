# Implementation Plan — play-spot Backend REST API

## 0. Current State

The project is a vanilla NestJS 11 scaffold with no additional dependencies. Everything needs to be built from scratch.

---

## Phase 0 — Project Bootstrap & Environment

### 0.1 Install Dependencies

```bash
# Runtime
npm i @nestjs/config @nestjs/typeorm typeorm pg @nestjs/passport passport passport-jwt @nestjs/swagger class-validator class-transformer @nestjs/event-emitter @nestjs/throttler @supabase/supabase-js

# Dev
npm i -D @types/passport-jwt
```

| Package | Purpose |
|---|---|
| `@nestjs/config` | `.env` management via `ConfigModule` |
| `@nestjs/typeorm` + `typeorm` + `pg` | TypeORM with Postgres driver — all entity CRUD |
| `@nestjs/passport` + `passport` + `passport-jwt` | JWT validation (tokens issued by Supabase) |
| `@supabase/supabase-js` | **Auth-only**: used inside `AuthModule` to verify/decode Supabase JWTs |
| `@nestjs/swagger` | OpenAPI doc generation |
| `class-validator` + `class-transformer` | DTO validation pipeline |
| `@nestjs/event-emitter` | Internal domain events |
| `@nestjs/throttler` | Rate limiting |

### 0.2 Environment Files

Create `.env` (gitignored) and `.env.example` (committed):

```env
# .env / .env.example
PORT=3000

# Postgres (direct connection, used by TypeORM)
DB_HOST=db.<project-ref>.supabase.co
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=<password>
DB_NAME=postgres

# Supabase Auth
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_ANON_KEY=<anon-key>
SUPABASE_JWT_SECRET=<jwt-secret>

# Throttler
THROTTLE_TTL=60000
THROTTLE_LIMIT=20
```

### 0.3 ConfigModule Setup

Register `ConfigModule.forRoot({ isGlobal: true })` in `AppModule`. Access values via `ConfigService` — never read `process.env` directly in application code.

### 0.4 TypeORM Setup

Register in `AppModule`:

```typescript
TypeOrmModule.forRootAsync({
  inject: [ConfigService],
  useFactory: (cfg: ConfigService) => ({
    type: 'postgres',
    host: cfg.get('DB_HOST'),
    port: cfg.get<number>('DB_PORT'),
    username: cfg.get('DB_USERNAME'),
    password: cfg.get('DB_PASSWORD'),
    database: cfg.get('DB_NAME'),
    autoLoadEntities: true,
    synchronize: false,       // use migrations
    migrations: ['dist/migrations/*.js'],
  }),
});
```

> **Key rule:** `synchronize: false` in all environments. Schema changes via TypeORM migrations only.

### 0.5 Global Pipes, Filters, Swagger

In main.ts:

```typescript
app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
app.enableCors();
// Swagger
const config = new DocumentBuilder()
  .setTitle('PlaySpot API')
  .setVersion('1.0')
  .addBearerAuth()
  .build();
SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, config));
```

---

## Phase 1 — Target Directory Structure

```
src/
├── main.ts
├── app.module.ts
├── config/
│   └── typeorm.config.ts            # DataSource export for CLI migrations
├── common/
│   ├── decorators/
│   │   └── current-user.decorator.ts
│   ├── filters/
│   │   └── all-exceptions.filter.ts
│   ├── guards/
│   │   ├── jwt-auth.guard.ts
│   │   └── roles.guard.ts
│   ├── interceptors/
│   │   └── transform.interceptor.ts
│   ├── enums/
│   │   ├── sport-type.enum.ts
│   │   └── reservation-status.enum.ts
│   └── interfaces/
│       └── jwt-payload.interface.ts
├── auth/
│   ├── auth.module.ts
│   └── strategies/
│       └── supabase-jwt.strategy.ts
├── establishments/
│   ├── establishments.module.ts
│   ├── establishments.controller.ts
│   ├── establishments.service.ts
│   ├── entities/
│   │   └── establishment.entity.ts
│   └── dto/
│       ├── create-establishment.dto.ts
│       ├── update-establishment.dto.ts
│       └── query-establishment.dto.ts
├── bookable-units/
│   ├── bookable-units.module.ts
│   ├── bookable-units.controller.ts
│   ├── bookable-units.service.ts
│   ├── entities/
│   │   └── bookable-unit.entity.ts
│   └── dto/
│       ├── create-bookable-unit.dto.ts
│       └── update-bookable-unit.dto.ts
├── time-slots/
│   ├── time-slots.module.ts
│   ├── time-slots.controller.ts
│   ├── time-slots.service.ts
│   ├── entities/
│   │   └── time-slot.entity.ts
│   └── dto/
│       ├── create-time-slot.dto.ts
│       ├── create-time-slots-bulk.dto.ts
│       └── update-time-slot.dto.ts
├── reservations/
│   ├── reservations.module.ts
│   ├── reservations.controller.ts
│   ├── reservations.service.ts
│   ├── booking-engine/
│   │   └── booking-engine.service.ts
│   ├── availability/
│   │   └── availability.service.ts
│   ├── entities/
│   │   ├── reservation.entity.ts
│   │   └── reservation-slot.entity.ts
│   ├── dto/
│   │   ├── create-reservation.dto.ts
│   │   └── query-availability.dto.ts
│   └── events/
│       ├── reservation-created.event.ts
│       └── reservation-cancelled.event.ts
└── migrations/
    └── (TypeORM migration files)
```

---

## Phase 2 — Authentication Module

### Approach

Supabase issues JWTs on login (handled client-side). The backend **only validates** those JWTs — it never creates sessions or manages passwords.

### Implementation Steps

| # | Task | Details |
|---|---|---|
| 2.1 | Create `AuthModule` | Registers `PassportModule` with `defaultStrategy: 'jwt'` |
| 2.2 | Implement `SupabaseJwtStrategy` | Extends `PassportStrategy(Strategy, 'jwt')`. Extracts bearer token, validates using `SUPABASE_JWT_SECRET`, returns `{ userId, email }` payload. Uses `passReqToCallback: false` and `secretOrKey` from `ConfigService`. |
| 2.3 | Create `JwtAuthGuard` | Extends `AuthGuard('jwt')`. Will be applied per-route or per-controller. |
| 2.4 | Create `@CurrentUser()` decorator | Custom param decorator that extracts the user from `request.user`. |
| 2.5 | Create `RolesGuard` | Reads `@SetMetadata('roles', [...])` and checks user role. For Phase 1 the notion of "owner" is checked in services by comparing `userId === establishment.ownerId`. |

**Key constraint:** `@supabase/supabase-js` is imported **only** in `auth/` module for token introspection if ever needed beyond raw JWT verification. All entity management uses TypeORM.

---

## Phase 3 — Entity Definitions (TypeORM)

### 3.1 Enums

```typescript
// sport-type.enum.ts
export enum SportType {
  PADEL = 'padel',
  FOOTBALL = 'football',
  TENNIS = 'tennis',
  BASKETBALL = 'basketball',
  OTHER = 'other',
}

// reservation-status.enum.ts
export enum ReservationStatus {
  CONFIRMED = 'confirmed',
  CANCELLED = 'cancelled',
}
```

### 3.2 Entities

| Entity | Table | Key columns | Relations |
|---|---|---|---|
| `Establishment` | `establishments` | `id` (uuid PK), `ownerId` (uuid — Supabase `auth.users.id`), `name`, `description`, `address`, `city`, `country`, `state`, `zipCode`, `longitude`, `latitude`, `createdAt` | `OneToMany → BookableUnit` |
| `BookableUnit` | `bookable_units` | `id` (uuid PK), `establishmentId` (FK), `name`, `sportType` (enum), `description`, `isActive` (default true), `createdAt` | `ManyToOne → Establishment`, `OneToMany → TimeSlot` |
| `TimeSlot` | `time_slots` | `id` (uuid PK), `bookableUnitId` (FK), `dayOfWeek` (smallint 0–6), `startTime` (time), `endTime` (time), `isActive` (default true) | `ManyToOne → BookableUnit`, `OneToMany → ReservationSlot` |
| `Reservation` | `reservations` | `id` (uuid PK), `userId` (uuid — Supabase), `status` (enum), `notes` (nullable), `createdAt` | `OneToMany → ReservationSlot` |
| `ReservationSlot` | `reservation_slots` | `id` (uuid PK), `reservationId` (FK), `timeSlotId` (FK), `date` (date) | `ManyToOne → Reservation`, `ManyToOne → TimeSlot` |

### 3.3 Critical Index

A **partial unique index** on `reservation_slots` to prevent double-booking:

```sql
CREATE UNIQUE INDEX idx_unique_active_booking
ON reservation_slots (time_slot_id, date)
WHERE reservation_id IN (
  SELECT id FROM reservations WHERE status = 'confirmed'
);
```

> Since partial unique indexes with subqueries aren't directly supported, implement this as a unique index on `(time_slot_id, date)` in `reservation_slots` combined with **removing rows** (or soft-deleting via status) on cancellation. Alternatively, enforce at application level inside a serializable transaction (see Phase 5).

### 3.4 Migrations

Generate initial migration after entities are coded:

```bash
npx typeorm migration:generate src/migrations/InitialSchema -d src/config/typeorm.config.ts
npx typeorm migration:run -d src/config/typeorm.config.ts
```

Create a `typeorm.config.ts` `DataSource` export specifically for the CLI (separate from the NestJS module registration).

---

## Phase 4 — CRUD Modules (Establishments, Bookable Units, Time Slots)

Each module follows the same pattern:

### Pattern per Module

1. **Entity** — already defined in Phase 3.
2. **DTOs** — `Create*Dto`, `Update*Dto` (using `PartialType`), optional `Query*Dto`.
3. **Service** — injects `Repository<Entity>` via `@InjectRepository()`. All DB access via TypeORM repository methods.
4. **Controller** — thin layer, delegates to service. Protected with `@UseGuards(JwtAuthGuard)` on write operations.
5. **Module** — imports `TypeOrmModule.forFeature([Entity])`, exports `Service` for cross-module use.

### 4.1 Establishments Module

| Endpoint | Guard | Service method | Notes |
|---|---|---|---|
| `GET /establishments` | None (public) | `findAll(query)` | Filter by `city`, `sportType` (join to units). Paginated. |
| `GET /establishments/:id` | None (public) | `findOne(id)` | Includes bookable units count. |
| `POST /establishments` | `JwtAuthGuard` | `create(dto, userId)` | Sets `ownerId` to authenticated user. |
| `PATCH /establishments/:id` | `JwtAuthGuard` | `update(id, dto, userId)` | Verifies `ownerId === userId` or throws `ForbiddenException`. |
| `DELETE /establishments/:id` | `JwtAuthGuard` | `remove(id, userId)` | Ownership check. Cascades or blocks if units exist. |
|  |  |  | Los campos de localización (`country`, `state`, `zipCode`, `longitude`, `latitude`) deben ser gestionados en los DTOs, entidad, migración y API |

### 4.2 Bookable Units Module

| Endpoint | Guard | Service method | Notes |
|---|---|---|---|
| `GET /establishments/:estId/bookable-units` | None | `findByEstablishment(estId)` | Public listing. |
| `GET /bookable-units/:id` | None | `findOne(id)` | Public detail. |
| `POST /establishments/:estId/bookable-units` | `JwtAuthGuard` | `create(estId, dto, userId)` | Verifies user owns the establishment. |
| `PATCH /bookable-units/:id` | `JwtAuthGuard` | `update(id, dto, userId)` | Ownership via unit → establishment → ownerId. |
| `DELETE /bookable-units/:id` | `JwtAuthGuard` | `remove(id, userId)` | Same ownership chain. |

### 4.3 Time Slots Module

| Endpoint | Guard | Service method | Notes |
|---|---|---|---|
| `GET /bookable-units/:unitId/time-slots` | None | `findByUnit(unitId)` | Returns weekly template. |
| `POST /bookable-units/:unitId/time-slots` | `JwtAuthGuard` | `create(unitId, dto, userId)` | Ownership check via unit→establishment. Validates no overlapping slots for same day/unit. |
| `POST /bookable-units/:unitId/time-slots/bulk` | `JwtAuthGuard` | `createBulk(unitId, dto, userId)` | Array of slots, validated and inserted in a transaction. |
| `PATCH /time-slots/:id` | `JwtAuthGuard` | `update(id, dto, userId)` | Ownership chain. |
| `DELETE /time-slots/:id` | `JwtAuthGuard` | `remove(id, userId)` | Ownership chain. Blocks if slot has future confirmed reservations. |

---

## Phase 5 — Reservations Module (Booking Engine)

This is the **critical core**. Split into three services:

### 5.1 `AvailabilityService`

**Method:** `getAvailability(unitId: string, date: Date)`

1. Determine `dayOfWeek` from `date`.
2. Query active `TimeSlot` records where `bookableUnitId = unitId AND dayOfWeek = dow`.
3. Left-join `ReservationSlot` where `date = target date` and related `Reservation.status = 'confirmed'`.
4. Return each slot with `{ slotId, startTime, endTime, isAvailable: boolean }`.

### 5.2 `BookingEngineService`

**Method:** `createReservation(dto: CreateReservationDto, userId: string)`

Executes **inside a serializable transaction** (`queryRunner`):

| Step | Validation | Error |
|---|---|---|
| 1 | All `slotIds` exist and `isActive = true` | `NotFoundException` |
| 2 | All slots belong to the **same** `bookableUnit` | `BadRequestException` |
| 3 | `date` day-of-week matches slots' `dayOfWeek` | `BadRequestException` |
| 4 | Slots are **contiguous** (sort by `startTime`; `endTime[i] === startTime[i+1]`) | `BadRequestException` |
| 5 | **Lock rows** — `SELECT ... FOR UPDATE` on existing `ReservationSlot` rows for those `(timeSlotId, date)` with confirmed reservations. If any exist → `ConflictException` | `ConflictException` |
| 6 | Insert `Reservation` (status=confirmed) + `ReservationSlot` rows | — |
| 7 | Emit `reservation.created` event | — |

**Concurrency safety:** Step 5 uses `SELECT ... FOR UPDATE` within a `SERIALIZABLE` or `REPEATABLE READ` transaction to prevent race conditions on double-booking.

### 5.3 `ReservationsService`

| Method | Description |
|---|---|
| `findAllByUser(userId)` | User's reservations with slots and unit info |
| `findOne(id, userId)` | Single reservation detail (ownership check) |
| `cancel(id, userId)` | Sets `status = cancelled`. Emits `reservation.cancelled` event. Only the reservation owner can cancel. |

### 5.4 Controller Endpoints

| Endpoint | Guard | Handler |
|---|---|---|
| `GET /bookable-units/:id/availability?date=YYYY-MM-DD` | None | `AvailabilityService.getAvailability()` |
| `GET /reservations` | `JwtAuthGuard` | `ReservationsService.findAllByUser()` |
| `GET /reservations/:id` | `JwtAuthGuard` | `ReservationsService.findOne()` |
| `POST /reservations` | `JwtAuthGuard` | `BookingEngineService.createReservation()` |
| `DELETE /reservations/:id` | `JwtAuthGuard` | `ReservationsService.cancel()` |

### 5.5 `CreateReservationDto`

```typescript
export class CreateReservationDto {
  @IsDateString()
  date: string;

  @IsArray()
  @ArrayMinSize(1)
  @IsUUID('4', { each: true })
  slotIds: string[];

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}
```

---

## Phase 6 — Events

Register `EventEmitterModule.forRoot()` in `AppModule`.

| Event class | Payload | Emitted by |
|---|---|---|
| `ReservationCreatedEvent` | `{ reservationId, userId, date, slotIds }` | `BookingEngineService` |
| `ReservationCancelledEvent` | `{ reservationId, userId }` | `ReservationsService` |
| `EstablishmentCreatedEvent` | `{ establishmentId, ownerId }` | `EstablishmentsService` |

Listeners can be added later (notifications, analytics) without modifying core services.

---

## Phase 7 — Cross-Cutting Concerns

| Concern | Implementation |
|---|---|
| **Global Exception Filter** | `AllExceptionsFilter` — catches all exceptions, returns `{ statusCode, timestamp, path, message }` |
| **Transform Interceptor** | Wraps responses in `{ data: T }` envelope |
| **Rate Limiting** | `ThrottlerModule.forRoot({ ttl: 60000, limit: 20 })` globally; tighter limits on `POST /reservations` (e.g., 5/min) |
| **CORS** | `app.enableCors()` with configurable origins from `.env` |
| **Validation Pipe** | Global `ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true })` |

---

## Phase 8 — Testing Strategy

### Unit Tests (per service)

- Mock `Repository<Entity>` using `jest.fn()` factories.
- `BookingEngineService`: test each validation step independently, mock `queryRunner` for transaction tests.
- `AvailabilityService`: test slot filtering and availability computation.

### Integration Tests (per module)

- Use `TestingModule` with an in-memory or test Postgres instance.
- Test full controller → service → repository flows.

### E2E Tests

- `supertest` against a running app with test DB.
- Test auth flow (valid/invalid JWT), CRUD cycles, double-booking rejection, cancellation.

---

## Implementation Order (Step-by-Step)

| Step | What to build | Depends on |
|---|---|---|
| **1** | Install deps, `.env`, `ConfigModule`, TypeORM connection, Swagger setup | — |
| **2** | Enums, all 5 entity definitions, initial migration | Step 1 |
| **3** | `AuthModule` — JWT strategy, guard, `@CurrentUser` decorator | Step 1 |
| **4** | `EstablishmentsModule` — full CRUD + tests | Steps 2, 3 |
| **5** | `BookableUnitsModule` — full CRUD + tests | Steps 2, 3, 4 |
| **6** | `TimeSlotsModule` — full CRUD + bulk endpoint + tests | Steps 2, 3, 5 |
| **7** | `ReservationsModule` — availability, booking engine, cancellation + tests | Steps 2, 3, 6 |
| **8** | Events (`EventEmitterModule` + event classes) | Step 7 |
| **9** | Global filter, interceptor, throttler, CORS config | Any time |
| **10** | E2E tests for complete flows | All above |

---

## AppModule Final Shape

```typescript
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({ /* ... */ }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 20 }]),
    EventEmitterModule.forRoot(),
    AuthModule,
    EstablishmentsModule,
    BookableUnitsModule,
    TimeSlotsModule,
    ReservationsModule,
  ],
})
export class AppModule {}
```

---

Say **"generate"** to begin the code generation process for any or all of these steps, or specify which step/module you'd like me to implement first.