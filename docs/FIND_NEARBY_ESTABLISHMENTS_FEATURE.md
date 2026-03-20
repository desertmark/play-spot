### 1. API Interface

**Endpoint**
```
GET /establishments/nearby
```

**Query Parameters** — unchanged.

**Example response**
```json
{
  "data": [
    {
      "id": "uuid",
      "name": "Hotel Gran Via",
      "address": "Gran Via 42",
      "city": "Madrid",
      "latitude": 40.4201,
      "longitude": -3.7056,
      "distanceKm": 1.23,
      "bookableUnits": [
        { "id": "uuid", "name": "Suite 101" }
      ]
    }
  ],
  "meta": {
    "total": 34,
    "limit": 10,
    "offset": 0,
    "radiusKm": 5
  }
}
```

---

### 2. DTO — unchanged

The query parameters stay the same, just move the file to the establishments module.

```typescript
// establishments/dto/nearby-establishments.dto.ts
import { Type } from 'class-transformer';
import { IsLatitude, IsLongitude, IsOptional, IsPositive, Max, Min } from 'class-validator';

export class NearbyEstablishmentsDto {
  @IsLatitude()
  @Type(() => Number)
  latitude: number;

  @IsLongitude()
  @Type(() => Number)
  longitude: number;

  @IsOptional()
  @IsPositive()
  @Max(100)
  @Type(() => Number)
  radius: number = 10;

  @IsOptional()
  @Min(1)
  @Max(100)
  @Type(() => Number)
  limit: number = 20;

  @IsOptional()
  @Min(0)
  @Type(() => Number)
  offset: number = 0;
}
```

---

### 3. Core Logic

The key structural change is that establishments are now the root aggregate. The query fetches them with their bookable units nested, rather than fetching units and joining upward.

```typescript
// establishments/establishments.service.ts
import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { NearbyEstablishmentsDto } from './dto/nearby-establishments.dto';

@Injectable()
export class EstablishmentsService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {}

  async findNearby(dto: NearbyEstablishmentsDto) {
    const { latitude, longitude, radius, limit, offset } = dto;
    const radiusMeters = radius * 1000;

    /*
     * Establishments are now the root of the query.
     * Bookable units are aggregated as JSON per establishment row,
     * avoiding a cartesian explosion while keeping a single round-trip.
     */
    const query = `
      SELECT
        e.id                                          AS "id",
        e.name                                        AS "name",
        e.address                                     AS "address",
        e.city                                        AS "city",
        e.country                                     AS "country",
        e.state                                       AS "state",
        e.latitude                                    AS "latitude",
        e.longitude                                   AS "longitude",
        ROUND(
          (ST_Distance(
            ST_MakePoint(e.longitude, e.latitude)::geography,
            ST_MakePoint($1, $2)::geography
          ) / 1000.0)::numeric, 2
        )                                             AS "distanceKm",
        COALESCE(
          JSON_AGG(
            JSON_BUILD_OBJECT('id', bu.id, 'name', bu.name)
          ) FILTER (WHERE bu.id IS NOT NULL),
          '[]'
        )                                             AS "bookableUnits",
        COUNT(*) OVER()                               AS "totalCount"
      FROM establishments e
      LEFT JOIN bookable_units bu ON bu.establishment_id = e.id
      WHERE ST_DWithin(
        ST_MakePoint(e.longitude, e.latitude)::geography,
        ST_MakePoint($1, $2)::geography,
        $3
      )
      GROUP BY e.id
      ORDER BY "distanceKm" ASC
      LIMIT $4
      OFFSET $5
    `;

    const rows = await this.dataSource.query(query, [
      longitude,    // $1
      latitude,     // $2
      radiusMeters, // $3
      limit,        // $4
      offset,       // $5
    ]);

    const total = rows.length > 0 ? parseInt(rows[0].totalCount, 10) : 0;

    return {
      data: rows.map(({ totalCount, ...row }) => ({
        ...row,
        distanceKm: parseFloat(row.distanceKm),
        latitude: parseFloat(row.latitude),
        longitude: parseFloat(row.longitude),
      })),
      meta: { total, limit, offset, radiusKm: radius },
    };
  }
}
```

```typescript
// establishments/establishments.controller.ts
import { Controller, Get, Query } from '@nestjs/common';
import { EstablishmentsService } from './establishments.service';
import { NearbyEstablishmentsDto } from './dto/nearby-establishments.dto';

@Controller('establishments')
export class EstablishmentsController {
  constructor(private readonly service: EstablishmentsService) {}

  @Get('nearby')
  findNearby(@Query() dto: NearbyEstablishmentsDto) {
    return this.service.findNearby(dto);
  }
}
```