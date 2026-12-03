import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { HubsModule } from './hubs/hubs.module';
import { EquipmentModule } from './equipment/equipment.module';
import { BookingsModule } from './bookings/bookings.module';
import { TariffsModule } from './tariffs/tariffs.module';
import { BatteryLoansModule } from './battery-loans/battery-loans.module';
import { SavedHubsModule } from './saved-hubs/saved-hubs.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    AuthModule,
    UsersModule,
    HubsModule,
    EquipmentModule,
    BookingsModule,
    TariffsModule,
    BatteryLoansModule,
    SavedHubsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}