import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BookableUnit } from './entities/bookable-unit.entity.js';
import { BookableUnitsService } from './bookable-units.service.js';
import { BookableUnitsController } from './bookable-units.controller.js';
import { EstablishmentsModule } from '../establishments/establishments.module.js';

@Module({
  imports: [TypeOrmModule.forFeature([BookableUnit]), EstablishmentsModule],
  controllers: [BookableUnitsController],
  providers: [BookableUnitsService],
  exports: [BookableUnitsService],
})
export class BookableUnitsModule {}
