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
  ) {}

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
