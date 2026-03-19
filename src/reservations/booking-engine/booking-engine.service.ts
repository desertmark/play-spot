import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { TimeSlot } from '../../time-slots/entities/time-slot.entity.js';
import { Reservation } from '../entities/reservation.entity.js';
import { ReservationSlot } from '../entities/reservation-slot.entity.js';
import { CreateReservationDto } from '../dto/create-reservation.dto.js';
import { ReservationCreatedEvent } from '../events/reservation-created.event.js';
import { ReservationStatus } from '../../common/enums/reservation-status.enum.js';

@Injectable()
export class BookingEngineService {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async createReservation(
    dto: CreateReservationDto,
    userId: string,
  ): Promise<Reservation> {
    return this.dataSource.transaction('REPEATABLE READ', async (manager) => {
      // Step 1: Load all slots and verify they exist & are active
      const slots = await manager.find(TimeSlot, {
        where: dto.slotIds.map((id) => ({ id })),
      });

      if (slots.length !== dto.slotIds.length) {
        throw new NotFoundException('One or more time slots not found');
      }

      const inactiveSlot = slots.find((s) => !s.isActive);
      if (inactiveSlot) {
        throw new BadRequestException(
          `Time slot ${inactiveSlot.id} is not active`,
        );
      }

      // Step 2: All slots must belong to the same bookable unit
      const unitIds = new Set(slots.map((s) => s.bookableUnitId));
      if (unitIds.size !== 1) {
        throw new BadRequestException(
          'All slots must belong to the same bookable unit',
        );
      }

      // Step 3: date day-of-week must match the slots' dayOfWeek
      const parsedDate = new Date(dto.date);
      const jsDay = parsedDate.getUTCDay();
      const dayOfWeek = jsDay === 0 ? 6 : jsDay - 1;
      const wrongDay = slots.find((s) => s.dayOfWeek !== dayOfWeek);
      if (wrongDay) {
        throw new BadRequestException(
          `Date ${dto.date} does not match day_of_week of slot ${wrongDay.id}`,
        );
      }

      // Step 4: Slots must be contiguous
      const sorted = [...slots].sort((a, b) =>
        a.startTime.localeCompare(b.startTime),
      );
      for (let i = 0; i < sorted.length - 1; i++) {
        if (sorted[i].endTime !== sorted[i + 1].startTime) {
          throw new BadRequestException('Slots must be contiguous');
        }
      }

      // Step 5: Lock and check availability (SELECT FOR UPDATE)
      const existing = await manager
        .createQueryBuilder(ReservationSlot, 'rs')
        .innerJoin('rs.reservation', 'r')
        .where('rs.time_slot_id IN (:...slotIds)', { slotIds: dto.slotIds })
        .andWhere('rs.date = :date', { date: dto.date })
        .andWhere('r.status = :status', { status: ReservationStatus.CONFIRMED })
        .setLock('pessimistic_write')
        .getMany();

      if (existing.length > 0) {
        throw new ConflictException(
          'One or more slots are already booked for this date',
        );
      }

      // Step 6: Create reservation and reservation slots
      const reservation = manager.create(Reservation, {
        userId,
        status: ReservationStatus.CONFIRMED,
        notes: dto.notes,
      });
      const savedReservation = await manager.save(Reservation, reservation);

      const reservationSlots = dto.slotIds.map((timeSlotId) =>
        manager.create(ReservationSlot, {
          reservationId: savedReservation.id,
          timeSlotId,
          date: dto.date,
        }),
      );
      await manager.save(ReservationSlot, reservationSlots);

      savedReservation.reservationSlots = reservationSlots;

      // Step 7: Emit domain event (outside transaction, after commit)
      setImmediate(() => {
        this.eventEmitter.emit(
          'reservation.created',
          new ReservationCreatedEvent(
            savedReservation.id,
            userId,
            dto.date,
            dto.slotIds,
          ),
        );
      });

      return savedReservation;
    });
  }
}
