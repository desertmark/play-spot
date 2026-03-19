import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TimeSlot } from '../../time-slots/entities/time-slot.entity.js';
import { ReservationSlot } from '../entities/reservation-slot.entity.js';
import { ReservationStatus } from '../../common/enums/reservation-status.enum.js';

export interface SlotAvailability {
  slotId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isAvailable: boolean;
}

@Injectable()
export class AvailabilityService {
  constructor(
    @InjectRepository(TimeSlot)
    private readonly timeSlotRepo: Repository<TimeSlot>,
    @InjectRepository(ReservationSlot)
    private readonly reservationSlotRepo: Repository<ReservationSlot>,
  ) {}

  async getAvailability(
    unitId: string,
    date: string,
  ): Promise<SlotAvailability[]> {
    const parsedDate = new Date(date);
    if (isNaN(parsedDate.getTime())) {
      throw new NotFoundException('Invalid date format');
    }

    // JS getDay(): 0=Sun, but our model uses 0=Mon … 6=Sun to align with ISO weekday
    // Convert: JS 0(Sun)->6, JS 1(Mon)->0 ... JS 6(Sat)->5
    const jsDay = parsedDate.getUTCDay();
    const dayOfWeek = jsDay === 0 ? 6 : jsDay - 1;

    const slots = await this.timeSlotRepo.find({
      where: { bookableUnitId: unitId, dayOfWeek, isActive: true },
      order: { startTime: 'ASC' },
    });

    if (slots.length === 0) {
      return [];
    }

    const bookedSlotIds = await this.reservationSlotRepo
      .createQueryBuilder('rs')
      .select('rs.time_slot_id', 'timeSlotId')
      .innerJoin('rs.reservation', 'r')
      .where('rs.time_slot_id IN (:...slotIds)', {
        slotIds: slots.map((s) => s.id),
      })
      .andWhere('rs.date = :date', { date })
      .andWhere('r.status = :status', { status: ReservationStatus.CONFIRMED })
      .getRawMany<{ timeSlotId: string }>();

    const bookedSet = new Set(bookedSlotIds.map((r) => r.timeSlotId));

    return slots.map((slot) => ({
      slotId: slot.id,
      dayOfWeek: slot.dayOfWeek,
      startTime: slot.startTime,
      endTime: slot.endTime,
      isAvailable: !bookedSet.has(slot.id),
    }));
  }
}
