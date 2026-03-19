import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Reservation } from './entities/reservation.entity.js';
import { ReservationSlot } from './entities/reservation-slot.entity.js';
import { TimeSlot } from '../time-slots/entities/time-slot.entity.js';
import { ReservationsService } from './reservations.service.js';
import { BookingEngineService } from './booking-engine/booking-engine.service.js';
import { AvailabilityService } from './availability/availability.service.js';
import { ReservationsController } from './reservations.controller.js';

@Module({
  imports: [TypeOrmModule.forFeature([Reservation, ReservationSlot, TimeSlot])],
  controllers: [ReservationsController],
  providers: [ReservationsService, BookingEngineService, AvailabilityService],
})
export class ReservationsModule {}
