import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BookableUnit } from './entities/bookable-unit.entity.js';
import { CreateBookableUnitDto } from './dto/create-bookable-unit.dto.js';
import { UpdateBookableUnitDto } from './dto/update-bookable-unit.dto.js';
import { TimeSlotsService } from '../time-slots/time-slots.service.js';
import { CreateTimeSlotsBulkDto } from '../time-slots/dto/create-time-slots-bulk.dto.js';
import { CreateTimeSlotDto } from '../time-slots/dto/create-time-slot.dto.js';
import { EstablishmentsService } from '../establishments/establishments.service.js';

@Injectable()
export class BookableUnitsService {
  constructor(
    @InjectRepository(BookableUnit)
    private readonly unitRepo: Repository<BookableUnit>,
    private readonly establishmentsService: EstablishmentsService,
    private readonly timeSlotsService: TimeSlotsService,
  ) { }

  async findByEstablishment(establishmentId: string): Promise<BookableUnit[]> {
    return this.unitRepo.find({ where: { establishmentId } });
  }

  async findOne(id: string): Promise<BookableUnit> {
    const unit = await this.unitRepo.findOne({
      where: { id },
      relations: ['establishment'],
    });
    if (!unit) {
      throw new NotFoundException(`Bookable unit ${id} not found`);
    }
    return unit;
  }

  async create(
    establishmentId: string,
    dto: CreateBookableUnitDto,
    userId: string,
  ): Promise<BookableUnit> {
    const establishment =
      await this.establishmentsService.findOne(establishmentId);
    this.establishmentsService.assertOwner(establishment, userId);
    const unit = await this.unitRepo.save(
      this.unitRepo.create({ ...dto, establishmentId }),
    );

    await this.timeSlotsService.generateDefaultTimeSlots(unit.id, userId);
    return unit;
  }

  async update(
    id: string,
    dto: UpdateBookableUnitDto,
    userId: string,
  ): Promise<BookableUnit> {
    const unit = await this.findOne(id);
    await this.assertUnitOwner(unit, userId);
    Object.assign(unit, dto);
    return this.unitRepo.save(unit);
  }

  async remove(id: string, userId: string): Promise<void> {
    const unit = await this.findOne(id);
    await this.assertUnitOwner(unit, userId);
    await this.unitRepo.remove(unit);
  }

  private async assertUnitOwner(
    unit: BookableUnit,
    userId: string,
  ): Promise<void> {
    const establishment = await this.establishmentsService.findOne(
      unit.establishmentId,
    );
    this.establishmentsService.assertOwner(establishment, userId);
  }
}
