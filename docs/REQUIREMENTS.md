# Plan de Desarrollo — Backend Reserva de Establecimientos Deportivos

Vamos paso a paso por los tres puntos que propones. Noto que tu solicitud va más allá del modo *API Architect* configurado en esta sesión, así que responderé como **arquitecto de backend** para ayudarte a construir el plan completo.

---

## 1. Diseño del Sistema — Funcionalidades y Alcance

### Actores
| Actor | Descripción |
|---|---|
| **Usuario** | Se registra vía login social, consulta disponibilidad y gestiona sus reservas |
| **Gestor de establecimiento** | Administra su establecimiento, unidades y horarios |
| **Sistema** | Motor de reservas, validación de reglas de negocio |

### Funcionalidades core

**Establecimientos**
  - Incluye campos de localización: país, estado, código postal, coordenadas (longitud, latitud)

- Cada unidad tiene su propio calendario de slots

**Slots de tiempo (plantilla semanal)**
- Definición de la plantilla recurrente: día de semana + hora inicio + hora fin
- Un slot pertenece a exactamente una unidad reservable

**Motor de reservas** *(núcleo crítico)*
- Consulta de disponibilidad por unidad y fecha
- Creación de reserva: usuario + fecha + uno o más slots contiguos de la misma unidad
- Validaciones de negocio (detalladas en §3)
- Cancelación de reserva

---

## 2. Modelo de Datos

```
┌─────────────────────┐       ┌───────────────────────┐
│    establishments   │       │    bookable_units     │
├─────────────────────┤       ├───────────────────────┤
│ id (uuid, PK)       │──┐    │ id (uuid, PK)         │
│ owner_id (uuid, FK) │  └───▶│ establishment_id (FK) │
│ name (text)         │       │ name (text)           │
│ description (text)  │       │ sport_type (enum)     │
│ address (text)      │       │ description (text)    │
│ city (text)         │       │ is_active (bool)      │
│ created_at          │       │ created_at            │
| zip_code (text)     |       └──────────┬────────────┘
│ country (text)      │                  │
│ state (text)        │                  │
│ longitude (float)   │                  │
│ latitude (float)    │                  |
└─────────────────────┘                  │
                                         │
                                          │
                              ┌───────────▼────────────┐
                              │      time_slots        │
                              ├────────────────────────┤
                              │ id (uuid, PK)          │
                              │ bookable_unit_id (FK)  │
                              │ day_of_week (0–6)      │  ← 0=Lun … 6=Dom
                              │ start_time (time)      │
                              │ end_time (time)        │
                              │ is_active (bool)       │
                              └──────────┬────────────┘
                                          │ referenciado en
                              ┌───────────▼───────────┐
                              │   reservation_slots    │
                              ├───────────────────────┤
                              │ id (uuid, PK)          │
                              │ reservation_id (FK)    │◀─┐
                              │ time_slot_id (FK)      │  │
                              │ date (date)            │  │
                              └───────────────────────┘   │
                                                          │
                              ┌────────────────────────┐  │
                              │     reservations       │  │
                              ├────────────────────────┤  │
                              │ id (uuid, PK)          │──┘
                              │ user_id (uuid, FK)     │  ← Supabase auth.users
                              │ status (enum)          │  ← confirmed|cancelled
                              │ notes (text, nullable) │
                              │ created_at             │
                              └────────────────────────┘
```

### Índices y constraints clave

```sql
-- Evita doble reserva del mismo slot en la misma fecha
UNIQUE (time_slot_id, date) ON reservation_slots
  WHERE reservation_id IN (SELECT id FROM reservations WHERE status = 'confirmed')

-- Garantiza que el día de la reserva cuadra con el día del slot
CHECK: EXTRACT(DOW FROM date) = day_of_week  (en la capa de aplicación o trigger)
```

### Enum: `sport_type`
`padel | football | tennis | basketball | other`

### Enum: `reservation_status`
`confirmed | cancelled`

---

## 3. Arquitectura — Módulos, Endpoints y Eventos

### Estructura de módulos NestJS

```
src/
├── auth/                   # Guard Supabase JWT
├── establishments/         # CRUD establecimientos
├── bookable-units/         # CRUD unidades reservables
├── time-slots/             # Gestión plantilla semanal
├── reservations/           # Motor de reservas (núcleo)
│   ├── booking-engine/     # Validaciones y lógica core
│   └── availability/       # Consulta de disponibilidad
└── common/                 # DTOs, guards, interceptors, pipes
```

---

### Endpoints REST

#### Auth (gestionado por Supabase, el backend solo valida el JWT)
| Método | Ruta | Descripción |
|---|---|---|
| — | — | Login social delegado a Supabase |

#### Establishments
| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/establishments` | Listado público (con filtros: ciudad, deporte) |
| `GET` | `/establishments/:id` | Detalle de un establecimiento |
| `POST` | `/establishments` | Crear establecimiento *(gestor)* |
| `PATCH` | `/establishments/:id` | Editar establecimiento *(gestor propietario)* |
| `DELETE` | `/establishments/:id` | Eliminar establecimiento *(gestor propietario)* |

#### Bookable Units
| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/establishments/:id/bookable-units` | Listar unidades de un establecimiento |
| `GET` | `/bookable-units/:id` | Detalle de una unidad |
| `POST` | `/establishments/:id/bookable-units` | Crear unidad *(gestor)* |
| `PATCH` | `/bookable-units/:id` | Editar unidad *(gestor)* |
| `DELETE` | `/bookable-units/:id` | Eliminar unidad *(gestor)* |

#### Time Slots
| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/bookable-units/:id/time-slots` | Ver plantilla semanal |
| `POST` | `/bookable-units/:id/time-slots` | Añadir slot a la plantilla |
| `POST` | `/bookable-units/:id/time-slots/bulk` | Añadir múltiples slots de golpe |
| `PATCH` | `/time-slots/:id` | Editar slot |
| `DELETE` | `/time-slots/:id` | Eliminar slot de plantilla |

#### Reservations *(Motor de reservas)*
| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/bookable-units/:id/availability?date=YYYY-MM-DD` | Slots libres/ocupados para una fecha |
| `GET` | `/reservations` | Reservas del usuario autenticado |
| `GET` | `/reservations/:id` | Detalle de una reserva |
| `POST` | `/reservations` | **Crear reserva** *(lógica crítica)* |
| `DELETE` | `/reservations/:id` | Cancelar reserva |

---

### Lógica de validación del motor de reservas (`POST /reservations`)

Al recibir `{ date, slot_ids[] }` el sistema ejecuta en orden:

```
1. Verificar que todos los slot_ids existen y están activos
2. Verificar que todos pertenecen a la misma bookable_unit
3. Verificar que date coincide con el day_of_week de los slots
4. Verificar que los slots son contiguos
   └─ Ordenar por start_time; end_time[i] == start_time[i+1]
5. Verificar disponibilidad (ningún slot+fecha ya reservado con status=confirmed)
6. Crear reservation + reservation_slots en una transacción atómica
```

---

### Eventos del sistema (para extensibilidad futura)

Aunque ahora no hay frontend ni pagos, conviene emitir eventos internos con el `EventEmitter` de NestJS:

| Evento | Cuándo se dispara |
|---|---|
| `reservation.created` | Reserva confirmada exitosamente |
| `reservation.cancelled` | Reserva cancelada por el usuario |
| `establishment.created` | Nuevo establecimiento registrado |

---

## Próximos pasos sugeridos

```
Fase 1 — Fundamentos
  ✅ Setup NestJS + Supabase client
  ✅ Auth Guard con JWT de Supabase
  ✅ Módulo Establishments (CRUD)
  ✅ Módulo Bookable Units (CRUD)
  ✅ Módulo Time Slots (plantilla semanal)

Fase 2 — Motor de reservas
  ✅ Endpoint de disponibilidad
  ✅ Creación de reserva con todas las validaciones
  ✅ Cancelación de reserva
  ✅ Tests unitarios del booking engine

Fase 3 — Hardening
  ✅ Control de concurrencia (locking a nivel DB)
  ✅ Rate limiting
  ✅ Documentación OpenAPI (Swagger)
```

---

¿Quieres que profundice en alguna parte concreta? Por ejemplo puedo:
- Generar el **schema SQL completo** para Supabase
- Arrancar con la implementación de un módulo concreto en NestJS
- Detallar la lógica de **control de concurrencia** en el motor de reservas