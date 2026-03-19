import { IsDateString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class QueryAvailabilityDto {
  @ApiProperty({ example: '2026-04-01' })
  @IsDateString()
  date: string;
}
