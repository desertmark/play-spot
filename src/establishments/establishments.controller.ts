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
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { EstablishmentsService } from './establishments.service.js';
import { CreateEstablishmentDto } from './dto/create-establishment.dto.js';
import { UpdateEstablishmentDto } from './dto/update-establishment.dto.js';
import { QueryEstablishmentDto } from './dto/query-establishment.dto.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import type { JwtPayload } from '../common/interfaces/jwt-payload.interface.js';

@ApiTags('establishments')
@Controller('establishments')
export class EstablishmentsController {
  constructor(private readonly establishmentsService: EstablishmentsService) { }

  @Get()
  findAll(@Query() query: QueryEstablishmentDto) {
    return this.establishmentsService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.establishmentsService.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  /**
   * Find nearby establishments endpoint
   */
  @Get('nearby')
  findNearby(
    @Query()
    dto: import('./dto/nearby-establishments.dto').NearbyEstablishmentsDto,
  ) {
    return this.establishmentsService.findNearby(dto);
  }
  @ApiBearerAuth()
  create(@Body() dto: CreateEstablishmentDto, @CurrentUser() user: JwtPayload) {
    return this.establishmentsService.create(dto, user.sub);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateEstablishmentDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.establishmentsService.update(id, dto, user.sub);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.establishmentsService.remove(id, user.sub);
  }
}
