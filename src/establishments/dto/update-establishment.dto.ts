import { PartialType } from '@nestjs/swagger';
import { CreateEstablishmentDto } from './create-establishment.dto.js';

export class UpdateEstablishmentDto extends PartialType(
  CreateEstablishmentDto,
) { }
