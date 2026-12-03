import { Module } from '@nestjs/common';
import { BatteryLoansController } from './battery-loans.controller';
import { BatteryLoansService } from './battery-loans.service';

@Module({
  controllers: [BatteryLoansController],
  providers: [BatteryLoansService]
})
export class BatteryLoansModule {}
