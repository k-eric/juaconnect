import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsInt,
  Min,
} from 'class-validator';

export class CreateEquipmentDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsString()
  @IsNotEmpty()
  category: string;

  @IsInt()
  @Min(1)
  powerWatts: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  capacityWh?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  quantity?: number;
}
