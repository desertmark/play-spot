import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ReservationsService } from './reservations.service.js';
import { BookingEngineService } from './booking-engine/booking-engine.service.js';
import { AvailabilityService } from './availability/availability.service.js';
import { CreateReservationDto } from './dto/create-reservation.dto.js';
import { QueryAvailabilityDto } from './dto/query-availability.dto.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import type { JwtPayload } from '../common/interfaces/jwt-payload.interface.js';
import { Throttle } from '@nestjs/throttler';

@ApiTags('reservations')
@Controller()
export class ReservationsController {
  constructor(
    private readonly reservationsService: ReservationsService,
    private readonly bookingEngineService: BookingEngineService,
    private readonly availabilityService: AvailabilityService,
  ) {}

  @Get('bookable-units/:unitId/availability')
  getAvailability(
    @Param('unitId', ParseUUIDPipe) unitId: string,
    @Query() query: QueryAvailabilityDto,
  ) {
    return this.availabilityService.getAvailability(unitId, query.date);
  }

  @Get('reservations')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  findAll(@CurrentUser() user: JwtPayload) {
    return this.reservationsService.findAllByUser(user.sub);
  }

  @Get('reservations/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.reservationsService.findOne(id, user.sub);
  }

  @Post('reservations')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  create(@Body() dto: CreateReservationDto, @CurrentUser() user: JwtPayload) {
    return this.bookingEngineService.createReservation(dto, user.sub);
  }

  @Delete('reservations/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  cancel(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.reservationsService.cancel(id, user.sub);
  }
}
