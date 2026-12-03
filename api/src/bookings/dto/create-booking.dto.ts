import {
  IsUUID,
  IsDateString,
} from 'class-validator';

export class CreateBookingDto {
  @IsUUID()
  equipmentBayId: string;

  @IsDateString()
  startTime: string;

  @IsDateString()
  endTime: string;
}