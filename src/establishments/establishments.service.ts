import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Establishment } from './entities/establishment.entity.js';
import { CreateEstablishmentDto } from './dto/create-establishment.dto.js';
import { UpdateEstablishmentDto } from './dto/update-establishment.dto.js';
import { QueryEstablishmentDto } from './dto/query-establishment.dto.js';
import { EstablishmentCreatedEvent } from './events/establishment-created.event.js';

@Injectable()
export class EstablishmentsService {
  constructor(
    @InjectRepository(Establishment)
    private readonly establishmentRepo: Repository<Establishment>,
    private readonly eventEmitter: EventEmitter2,
  ) { }

  /**
   * Find nearby establishments with nested bookable units.
   * Uses geospatial query for distance and aggregation.
   */
  async findNearby(dto: import('./dto/nearby-establishments.dto').NearbyEstablishmentsDto) {
    const { latitude, longitude, radius, limit, offset } = dto;
    const radiusMeters = radius * 1000;

    // Use raw SQL for geospatial search and aggregation
    const query = `
      SELECT
        e.id AS "id",
        e.name AS "name",
        e.address AS "address",
        e.city AS "city",
        e.country AS "country",
        e.state AS "state",
        e.latitude AS "latitude",
        e.longitude AS "longitude",
        ROUND((ST_Distance(
          ST_MakePoint(e.longitude, e.latitude)::geography,
          ST_MakePoint($1, $2)::geography
        ) / 1000.0)::numeric, 2) AS "distanceKm",
        COALESCE(
          JSON_AGG(
            JSON_BUILD_OBJECT('id', bu.id, 'name', bu.name)
          ) FILTER (WHERE bu.id IS NOT NULL),
          '[]'
        ) AS "bookableUnits",
        COUNT(*) OVER() AS "totalCount"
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

    // Use the app's DB connection
    const rows = await this.establishmentRepo.query(query, [
      longitude,    // $1
      latitude,     // $2
      radiusMeters, // $3
      limit,        // $4
      offset,       // $5
    ]);

    const total = rows.length > 0 ? parseInt(rows[0].totalCount, 10) : 0;

    // Adapt response structure to app conventions
    return {
      items: rows.map(({ totalCount, ...row }) => ({
        ...row,
        distanceKm: parseFloat(row.distanceKm),
        latitude: parseFloat(row.latitude),
        longitude: parseFloat(row.longitude),
      })),
      meta: { total, limit, offset, radiusKm: radius },
    };
  }

  async findAll(
    query: QueryEstablishmentDto,
  ): Promise<{ items: Establishment[]; total: number }> {
    const { city, sportType, page = 1, limit = 20 } = query;
    const qb = this.establishmentRepo
      .createQueryBuilder('est')
      .leftJoin('est.bookableUnits', 'unit');

    if (city) {
      qb.andWhere('LOWER(est.city) = LOWER(:city)', { city });
    }
    if (sportType) {
      qb.andWhere('unit.sportType = :sportType', { sportType });
    }

    qb.distinct(true)
      .skip((page - 1) * limit)
      .take(limit)
      .orderBy('est.createdAt', 'DESC');

    const [items, total] = await qb.getManyAndCount();
    return { items, total };
  }

  async findOne(id: string): Promise<Establishment> {
    const establishment = await this.establishmentRepo.findOne({
      where: { id },
      relations: ['bookableUnits'],
    });
    if (!establishment) {
      throw new NotFoundException(`Establishment ${id} not found`);
    }
    return establishment;
  }

  async create(
    dto: CreateEstablishmentDto,
    ownerId: string,
  ): Promise<Establishment> {
    const establishment = this.establishmentRepo.create({ ...dto, ownerId });
    const saved = await this.establishmentRepo.save(establishment);
    this.eventEmitter.emit(
      'establishment.created',
      new EstablishmentCreatedEvent(saved.id, ownerId),
    );
    return saved;
  }

  async update(
    id: string,
    dto: UpdateEstablishmentDto,
    userId: string,
  ): Promise<Establishment> {
    const establishment = await this.findOne(id);
    this.assertOwner(establishment, userId);
    Object.assign(establishment, dto);
    return this.establishmentRepo.save(establishment);
  }

  async remove(id: string, userId: string): Promise<void> {
    const establishment = await this.findOne(id);
    this.assertOwner(establishment, userId);
    await this.establishmentRepo.remove(establishment);
  }

  assertOwner(establishment: Establishment, userId: string): void {
    if (establishment.ownerId !== userId) {
      throw new ForbiddenException('You do not own this establishment');
    }
  }
}
