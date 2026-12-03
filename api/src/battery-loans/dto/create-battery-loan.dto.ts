import {
  IsInt,
  IsString,
  IsUUID,
  Min,
  MinLength,
} from 'class-validator';

export class CreateBatteryLoanDto {
  @IsUUID()
  hubId: string;

  @IsString()
  @MinLength(2)
  batteryModel: string;

  @IsInt()
  @Min(1)
  capacityWh: number;
}