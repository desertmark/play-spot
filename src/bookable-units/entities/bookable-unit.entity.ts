import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Establishment } from '../../establishments/entities/establishment.entity';
import { TimeSlot } from '../../time-slots/entities/time-slot.entity';
import { SportType } from '../../common/enums/sport-type.enum';

@Entity('bookable_units')
export class BookableUnit {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'establishment_id', type: 'uuid' })
  establishmentId: string;

  @Column({ type: 'text' })
  name: string;

  @Column({ type: 'enum', enum: SportType, name: 'sport_type' })
  sportType: SportType;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ManyToOne(() => Establishment, (est) => est.bookableUnits, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'establishment_id' })
  establishment: Establishment;

  @OneToMany(() => TimeSlot, (slot) => slot.bookableUnit)
  timeSlots: TimeSlot[];
}
