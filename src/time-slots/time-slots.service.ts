import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TimeSlot } from './entities/time-slot.entity.js';
import { CreateTimeSlotDto } from './dto/create-time-slot.dto.js';
import { UpdateTimeSlotDto } from './dto/update-time-slot.dto.js';
import { CreateTimeSlotsBulkDto } from './dto/create-time-slots-bulk.dto.js';
import { Inject, forwardRef } from '@nestjs/common';
import { BookableUnitsService } from '../bookable-units/bookable-units.service.js';
import { ReservationStatus } from '../common/enums/reservation-status.enum.js';

@Injectable()
export class TimeSlotsService {
  constructor(
    @InjectRepository(TimeSlot)
    private readonly slotRepo: Repository<TimeSlot>,
    @Inject(forwardRef(() => BookableUnitsService))
    private readonly bookableUnitsService: BookableUnitsService,
  ) { }

  async generateDefaultTimeSlots(
    bookableUnitId: string,
    userId: string,
  ): Promise<void> {
    // Generate default time slots: 1-hour slots, 8:00–22:00, Monday–Friday
    const slots: CreateTimeSlotDto[] = [];
    for (let dayOfWeek = 0; dayOfWeek <= 4; dayOfWeek++) {
      for (let hour = 8; hour < 22; hour++) {
        const start = hour.toString().padStart(2, '0') + ':00';
        const end = (hour + 1).toString().padStart(2, '0') + ':00';
        slots.push({
          dayOfWeek,
          startTime: start,
          endTime: end,
          isActive: true,
        } as CreateTimeSlotDto);
      }
    }
    await this.createBulk(bookableUnitId, { slots }, userId);
  }

  findByUnit(bookableUnitId: string): Promise<TimeSlot[]> {
    return this.slotRepo.find({ where: { bookableUnitId } });
  }

  async findOne(id: string): Promise<TimeSlot> {
    const slot = await this.slotRepo.findOne({
      where: { id },
      relations: ['bookableUnit', 'bookableUnit.establishment'],
    });
    if (!slot) {
      throw new NotFoundException(`Time slot ${id} not found`);
    }
    return slot;
  }

  async create(
    bookableUnitId: string,
    dto: CreateTimeSlotDto,
    userId: string,
  ): Promise<TimeSlot> {
    await this.assertUnitOwner(bookableUnitId, userId);
    await this.checkOverlap(
      bookableUnitId,
      dto.dayOfWeek,
      dto.startTime,
      dto.endTime,
    );
    const slot = this.slotRepo.create({ ...dto, bookableUnitId });
    return this.slotRepo.save(slot);
  }

  async createBulk(
    bookableUnitId: string,
    dto: CreateTimeSlotsBulkDto,
    userId: string,
  ): Promise<TimeSlot[]> {
    await this.assertUnitOwner(bookableUnitId, userId);
    const slots = dto.slots.map((s) =>
      this.slotRepo.create({ ...s, bookableUnitId }),
    );
    return this.slotRepo.save(slots);
  }

  async update(
    id: string,
    dto: UpdateTimeSlotDto,
    userId: string,
  ): Promise<TimeSlot> {
    const slot = await this.findOne(id);
    await this.assertUnitOwner(slot.bookableUnitId, userId);
    Object.assign(slot, dto);
    return this.slotRepo.save(slot);
  }

  async remove(id: string, userId: string): Promise<void> {
    const slot = await this.findOne(id);
    await this.assertUnitOwner(slot.bookableUnitId, userId);
    await this.assertNoFutureReservations(slot);
    await this.slotRepo.remove(slot);
  }

  private async assertUnitOwner(
    bookableUnitId: string,
    userId: string,
  ): Promise<void> {
    const unit = await this.bookableUnitsService.findOne(bookableUnitId);
    const establishment = unit.establishment;
    if (establishment.ownerId !== userId) {
      throw new ForbiddenException('You do not own this bookable unit');
    }
  }

  private async checkOverlap(
    bookableUnitId: string,
    dayOfWeek: number,
    startTime: string,
    endTime: string,
    excludeId?: string,
  ): Promise<void> {
    const qb = this.slotRepo
      .createQueryBuilder('ts')
      .where('ts.bookable_unit_id = :bookableUnitId', { bookableUnitId })
      .andWhere('ts.day_of_week = :dayOfWeek', { dayOfWeek })
      .andWhere('ts.start_time < :endTime', { endTime })
      .andWhere('ts.end_time > :startTime', { startTime });

    if (excludeId) {
      qb.andWhere('ts.id != :excludeId', { excludeId });
    }

    const count = await qb.getCount();
    if (count > 0) {
      throw new ConflictException('Time slot overlaps with an existing slot');
    }
  }

  private async assertNoFutureReservations(slot: TimeSlot): Promise<void> {
    const today = new Date().toISOString().split('T')[0];
    const count = await this.slotRepo
      .createQueryBuilder('ts')
      .innerJoin('ts.reservationSlots', 'rs')
      .innerJoin('rs.reservation', 'r')
      .where('ts.id = :id', { id: slot.id })
      .andWhere('rs.date >= :today', { today })
      .andWhere('r.status = :status', { status: ReservationStatus.CONFIRMED })
      .getCount();

    if (count > 0) {
      throw new BadRequestException(
        'Cannot delete a slot that has future confirmed reservations',
      );
    }
  }
}
