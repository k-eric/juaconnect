import { IsDateString, IsNumber, Min } from 'class-validator';

export class ApproveBatteryLoanDto {
  @IsNumber()
  @Min(1)
  dailyRate: number;

  @IsDateString()
  dueAt: string;
}