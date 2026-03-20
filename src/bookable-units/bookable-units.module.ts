import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BookableUnit } from './entities/bookable-unit.entity.js';
import { BookableUnitsService } from './bookable-units.service.js';
import { BookableUnitsController } from './bookable-units.controller.js';
import { EstablishmentsModule } from '../establishments/establishments.module.js';
import { forwardRef } from '@nestjs/common';
import { TimeSlotsModule } from '../time-slots/time-slots.module.js';
import { TimeSlotsService } from '../time-slots/time-slots.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([BookableUnit]), EstablishmentsModule, forwardRef(() => TimeSlotsModule)],
  controllers: [BookableUnitsController],
  providers: [BookableUnitsService],
  exports: [BookableUnitsService],
})
export class BookableUnitsModule { }
