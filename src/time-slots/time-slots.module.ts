import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TimeSlot } from './entities/time-slot.entity.js';
import { TimeSlotsService } from './time-slots.service.js';
import { TimeSlotsController } from './time-slots.controller.js';
import { forwardRef } from '@nestjs/common';
import { BookableUnitsModule } from '../bookable-units/bookable-units.module.js';

@Module({
  imports: [TypeOrmModule.forFeature([TimeSlot]), forwardRef(() => BookableUnitsModule)],
  controllers: [TimeSlotsController],
  providers: [TimeSlotsService],
  exports: [TimeSlotsService],
})
export class TimeSlotsModule { }
