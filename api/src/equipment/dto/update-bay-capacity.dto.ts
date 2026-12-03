import { IsInt, Min } from 'class-validator';

export class UpdateBayCapacityDto {
  @IsInt()
  @Min(0)
  availableCapacityWh: number;
}