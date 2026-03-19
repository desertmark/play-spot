import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { TimeSlotsService } from './time-slots.service.js';
import { CreateTimeSlotDto } from './dto/create-time-slot.dto.js';
import { UpdateTimeSlotDto } from './dto/update-time-slot.dto.js';
import { CreateTimeSlotsBulkDto } from './dto/create-time-slots-bulk.dto.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import type { JwtPayload } from '../common/interfaces/jwt-payload.interface.js';

@ApiTags('time-slots')
@Controller()
export class TimeSlotsController {
  constructor(private readonly timeSlotsService: TimeSlotsService) {}

  @Get('bookable-units/:unitId/time-slots')
  findByUnit(@Param('unitId', ParseUUIDPipe) unitId: string) {
    return this.timeSlotsService.findByUnit(unitId);
  }

  @Post('bookable-units/:unitId/time-slots')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  create(
    @Param('unitId', ParseUUIDPipe) unitId: string,
    @Body() dto: CreateTimeSlotDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.timeSlotsService.create(unitId, dto, user.sub);
  }

  @Post('bookable-units/:unitId/time-slots/bulk')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  createBulk(
    @Param('unitId', ParseUUIDPipe) unitId: string,
    @Body() dto: CreateTimeSlotsBulkDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.timeSlotsService.createBulk(unitId, dto, user.sub);
  }

  @Patch('time-slots/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTimeSlotDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.timeSlotsService.update(id, dto, user.sub);
  }

  @Delete('time-slots/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.timeSlotsService.remove(id, user.sub);
  }
}
