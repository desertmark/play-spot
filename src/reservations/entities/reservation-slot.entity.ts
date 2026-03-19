import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Reservation } from './reservation.entity.js';
import { TimeSlot } from '../../time-slots/entities/time-slot.entity.js';

@Entity('reservation_slots')
@Index('idx_unique_active_booking', ['timeSlotId', 'date'], { unique: true })
export class ReservationSlot {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'reservation_id', type: 'uuid' })
  reservationId: string;

  @Column({ name: 'time_slot_id', type: 'uuid' })
  timeSlotId: string;

  @Column({ type: 'date' })
  date: string;

  @ManyToOne(() => Reservation, (res) => res.reservationSlots, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'reservation_id' })
  reservation: Reservation;

  @ManyToOne(() => TimeSlot, (slot) => slot.reservationSlots, {
    onDelete: 'CASCADE',
    eager: true,
  })
  @JoinColumn({ name: 'time_slot_id' })
  timeSlot: TimeSlot;
}
