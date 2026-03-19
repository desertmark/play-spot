import { BookableUnit } from '../../bookable-units/entities/bookable-unit.entity';
import { ReservationSlot } from '../../reservations/entities/reservation-slot.entity';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('time_slots')
export class TimeSlot {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'bookable_unit_id', type: 'uuid' })
  bookableUnitId: string;

  @Column({ name: 'day_of_week', type: 'smallint' })
  dayOfWeek: number;

  @Column({ name: 'start_time', type: 'time' })
  startTime: string;

  @Column({ name: 'end_time', type: 'time' })
  endTime: string;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @ManyToOne(() => BookableUnit, (unit) => unit.timeSlots, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'bookable_unit_id' })
  bookableUnit: BookableUnit;

  @OneToMany(() => ReservationSlot, (rs) => rs.timeSlot)
  reservationSlots: ReservationSlot[];
}
