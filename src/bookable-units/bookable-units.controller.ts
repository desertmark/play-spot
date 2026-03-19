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
import { BookableUnitsService } from './bookable-units.service.js';
import { CreateBookableUnitDto } from './dto/create-bookable-unit.dto.js';
import { UpdateBookableUnitDto } from './dto/update-bookable-unit.dto.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import type { JwtPayload } from '../common/interfaces/jwt-payload.interface.js';

@ApiTags('bookable-units')
@Controller()
export class BookableUnitsController {
  constructor(private readonly bookableUnitsService: BookableUnitsService) {}

  @Get('establishments/:estId/bookable-units')
  findByEstablishment(@Param('estId', ParseUUIDPipe) estId: string) {
    return this.bookableUnitsService.findByEstablishment(estId);
  }

  @Get('bookable-units/:id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.bookableUnitsService.findOne(id);
  }

  @Post('establishments/:estId/bookable-units')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  create(
    @Param('estId', ParseUUIDPipe) estId: string,
    @Body() dto: CreateBookableUnitDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.bookableUnitsService.create(estId, dto, user.sub);
  }

  @Patch('bookable-units/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateBookableUnitDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.bookableUnitsService.update(id, dto, user.sub);
  }

  @Delete('bookable-units/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.bookableUnitsService.remove(id, user.sub);
  }
}
