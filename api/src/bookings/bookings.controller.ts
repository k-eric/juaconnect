
import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import type { Request } from 'express';

import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { JwtAuthGuard } from '../auth/jwt-auth/jwt-auth.guard';
import { Patch, Param, ParseUUIDPipe } from '@nestjs/common';
import { Roles } from '../auth/roles/roles.decorator';
import { RolesGuard } from '../auth/roles/roles.guard';
import { UpdateBookingStatusDto } from './dto/update-booking-status.dto';

interface AuthenticatedRequest extends Request {
  user: {
    id: string;
    email: string;
    role: string;
  };
}

@Controller('bookings')
@UseGuards(JwtAuthGuard)
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post()
  create(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateBookingDto,
  ) {
    return this.bookingsService.create(req.user.id, dto);
  }

  @Get('my-bookings')
  findMyBookings(@Req() req: AuthenticatedRequest) {
    return this.bookingsService.findMyBookings(req.user.id);
  }
  @Patch(':id/cancel')
cancelMyBooking(
  @Req() req: AuthenticatedRequest,
  @Param('id', ParseUUIDPipe) id: string,
) {
  return this.bookingsService.cancelMyBooking(req.user.id, id);
}
    @Get('operator-bookings')
@UseGuards(RolesGuard)
@Roles('ADMIN', 'OPERATOR')
findOperatorBookings(@Req() req: AuthenticatedRequest) {
  return this.bookingsService.findOperatorBookings(
    req.user.id,
    req.user.role,
  );
}

    @Patch(':id/status')
  @UseGuards(RolesGuard)
  @Roles('OPERATOR')
  updateStatus(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateBookingStatusDto,
  ) {
    return this.bookingsService.updateStatus(req.user.id, id, dto);
  }
}
