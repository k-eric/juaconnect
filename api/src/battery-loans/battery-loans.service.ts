import {
  Injectable,
  NotFoundException,
  BadRequestException,
    ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBatteryLoanDto } from './dto/create-battery-loan.dto';
import { ApproveBatteryLoanDto } from './dto/approve-battery-loan.dto';

@Injectable()
export class BatteryLoansService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateBatteryLoanDto) {
    const hub = await this.prisma.hub.findUnique({
      where: { id: dto.hubId },
    });

    if (!hub) {
      throw new NotFoundException('Energy hub not found');
    }

    if (!hub.isActive) {
      throw new BadRequestException(
        'Battery loans are unavailable at this hub',
      );
    }

    return this.prisma.batteryLoan.create({
      data: {
        userId,
        hubId: dto.hubId,
        batteryModel: dto.batteryModel,
        capacityWh: dto.capacityWh,
        dailyRate: 0,
        status: 'REQUESTED',
      },
    });
  }

  async findMyLoans(userId: string) {
    return this.prisma.batteryLoan.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }
  async findOperatorLoans(operatorId: string) {
  return this.prisma.batteryLoan.findMany({
    where: {
      hub: {
        operatorId,
      },
    },
    include: {
      user: {
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
        },
      },
      hub: {
        select: {
          id: true,
          name: true,
          county: true,
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  });
}
async approveLoan(
  operatorId: string,
  loanId: string,
  dto: ApproveBatteryLoanDto,
) {
  const loan = await this.prisma.batteryLoan.findUnique({
    where: { id: loanId },
    include: { hub: true },
  });

  if (!loan) {
    throw new NotFoundException('Battery loan request not found');
  }

  if (loan.hub.operatorId !== operatorId) {
    throw new ForbiddenException(
      'You can only manage loans for your own hubs',
    );
  }

  if (loan.status !== 'REQUESTED') {
    throw new BadRequestException(
      'Only requested loans can be approved',
    );
  }

  const dueAt = new Date(dto.dueAt);

  if (dueAt <= new Date()) {
    throw new BadRequestException(
      'Return deadline must be in the future',
    );
  }

  return this.prisma.batteryLoan.update({
    where: { id: loanId },
    data: {
      status: 'APPROVED',
      dailyRate: dto.dailyRate,
      approvedAt: new Date(),
      dueAt,
    },
  });
}
async rejectLoan(operatorId: string, loanId: string) {
  const loan = await this.prisma.batteryLoan.findUnique({
    where: { id: loanId },
    include: { hub: true },
  });

  if (!loan) {
    throw new NotFoundException('Battery loan request not found');
  }

  if (loan.hub.operatorId !== operatorId) {
    throw new ForbiddenException(
      'You can only manage loans for your own hubs',
    );
  }

  if (loan.status !== 'REQUESTED') {
    throw new BadRequestException(
      'Only requested loans can be rejected',
    );
  }

  return this.prisma.batteryLoan.update({
    where: { id: loanId },
    data: { status: 'REJECTED' },
  });
}
async activateLoan(operatorId: string, loanId: string) {
  const loan = await this.prisma.batteryLoan.findUnique({
    where: { id: loanId },
    include: { hub: true },
  });

  if (!loan) {
    throw new NotFoundException('Battery loan request not found');
  }

  if (loan.hub.operatorId !== operatorId) {
    throw new ForbiddenException(
      'You can only manage loans for your own hubs',
    );
  }

  if (loan.status !== 'APPROVED') {
    throw new BadRequestException(
      'Only approved loans can be activated',
    );
  }

  return this.prisma.batteryLoan.update({
    where: { id: loanId },
    data: {
      status: 'ACTIVE',
      activatedAt: new Date(),
    },
  });
}
async returnLoan(operatorId: string, loanId: string) {
  const loan = await this.prisma.batteryLoan.findUnique({
    where: { id: loanId },
    include: { hub: true },
  });

  if (!loan) {
    throw new NotFoundException('Battery loan request not found');
  }

  if (loan.hub.operatorId !== operatorId) {
    throw new ForbiddenException(
      'You can only manage loans for your own hubs',
    );
  }

  if (loan.status !== 'ACTIVE' || !loan.dueAt) {
    throw new BadRequestException(
      'Only active loans with a return deadline can be returned',
    );
  }

  const returnedAt = new Date();
  const overdueMs = returnedAt.getTime() - loan.dueAt.getTime();
  const overdueDays =
    overdueMs > 0 ? Math.ceil(overdueMs / (1000 * 60 * 60 * 24)) : 0;

  const overdueFee = overdueDays * Number(loan.dailyRate);

  return this.prisma.batteryLoan.update({
    where: { id: loanId },
    data: {
      status: 'RETURNED',
      returnedAt,
      overdueFee,
    },
  });
}
}