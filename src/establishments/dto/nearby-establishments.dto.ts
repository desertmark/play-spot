import { Type } from 'class-transformer';
import { IsLatitude, IsLongitude, IsOptional, IsPositive, Max, Min } from 'class-validator';

export class NearbyEstablishmentsDto {
    @IsLatitude()
    @Type(() => Number)
    latitude: number;

    @IsLongitude()
    @Type(() => Number)
    longitude: number;

    @IsOptional()
    @IsPositive()
    @Max(100)
    @Type(() => Number)
    radius: number = 10;

    @IsOptional()
    @Min(1)
    @Max(100)
    @Type(() => Number)
    limit: number = 20;

    @IsOptional()
    @Min(0)
    @Type(() => Number)
    offset: number = 0;
}
