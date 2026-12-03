import {
  Controller,
  Post,
  Get,
  Body,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth/jwt-auth.guard';
import { BatteryLoansService } from './battery-loans.service';
import { CreateBatteryLoanDto } from './dto/create-battery-loan.dto';
import { Patch, Param, ParseUUIDPipe } from '@nestjs/common';
import { Roles } from '../auth/roles/roles.decorator';
import { RolesGuard } from '../auth/roles/roles.guard';
import { ApproveBatteryLoanDto } from './dto/approve-battery-loan.dto';

interface AuthenticatedRequest extends Request {
  user: { id: string; email: string; role: string };
}

@Controller('battery-loans')
@UseGuards(JwtAuthGuard)
export class BatteryLoansController {
  constructor(private readonly batteryLoansService: BatteryLoansService) {}

  @Post()
  create(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateBatteryLoanDto,
  ) {
    return this.batteryLoansService.create(req.user.id, dto);
  }

  @Get('my-loans')
  findMyLoans(@Req() req: AuthenticatedRequest) {
    return this.batteryLoansService.findMyLoans(req.user.id);
  }
    @Get('operator-loans')
  @UseGuards(RolesGuard)
  @Roles('OPERATOR')
  findOperatorLoans(@Req() req: AuthenticatedRequest) {
    return this.batteryLoansService.findOperatorLoans(req.user.id);
  }
  @Patch(':id/approve')
@UseGuards(RolesGuard)
@Roles('OPERATOR')
approveLoan(
  @Req() req: AuthenticatedRequest,
  @Param('id', ParseUUIDPipe) id: string,
  @Body() dto: ApproveBatteryLoanDto,
) {
  return this.batteryLoansService.approveLoan(req.user.id, id, dto);
}

@Patch(':id/reject')
@UseGuards(RolesGuard)
@Roles('OPERATOR')
rejectLoan(
  @Req() req: AuthenticatedRequest,
  @Param('id', ParseUUIDPipe) id: string,
) {
  return this.batteryLoansService.rejectLoan(req.user.id, id);
}
@Patch(':id/activate')
@UseGuards(RolesGuard)
@Roles('OPERATOR')
activateLoan(
  @Req() req: AuthenticatedRequest,
  @Param('id', ParseUUIDPipe) id: string,
) {
  return this.batteryLoansService.activateLoan(req.user.id, id);
}
@Patch(':id/return')
@UseGuards(RolesGuard)
@Roles('OPERATOR')
returnLoan(
  @Req() req: AuthenticatedRequest,
  @Param('id', ParseUUIDPipe) id: string,
) {
  return this.batteryLoansService.returnLoan(req.user.id, id);
}
}