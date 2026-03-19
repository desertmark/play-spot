import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Reservation } from './entities/reservation.entity.js';
import { ReservationStatus } from '../common/enums/reservation-status.enum.js';
import { ReservationCancelledEvent } from './events/reservation-cancelled.event.js';

@Injectable()
export class ReservationsService {
  constructor(
    @InjectRepository(Reservation)
    private readonly reservationRepo: Repository<Reservation>,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  findAllByUser(userId: string): Promise<Reservation[]> {
    return this.reservationRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string, userId: string): Promise<Reservation> {
    const reservation = await this.reservationRepo.findOne({ where: { id } });
    if (!reservation) {
      throw new NotFoundException(`Reservation ${id} not found`);
    }
    if (reservation.userId !== userId) {
      throw new ForbiddenException('You do not own this reservation');
    }
    return reservation;
  }

  async cancel(id: string, userId: string): Promise<Reservation> {
    const reservation = await this.findOne(id, userId);
    if (reservation.status === ReservationStatus.CANCELLED) {
      return reservation;
    }
    reservation.status = ReservationStatus.CANCELLED;
    const updated = await this.reservationRepo.save(reservation);
    this.eventEmitter.emit(
      'reservation.cancelled',
      new ReservationCancelledEvent(id, userId),
    );
    return updated;
  }
}
