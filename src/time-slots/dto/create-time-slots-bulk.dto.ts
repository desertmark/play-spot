import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, ValidateNested } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { CreateTimeSlotDto } from './create-time-slot.dto.js';

export class CreateTimeSlotsBulkDto {
  @ApiProperty({ type: [CreateTimeSlotDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateTimeSlotDto)
  slots: CreateTimeSlotDto[];
}
