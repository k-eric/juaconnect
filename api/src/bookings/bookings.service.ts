
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { UpdateBookingStatusDto } from './dto/update-booking-status.dto';
import { BookingStatus } from '../generated/prisma/client';

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  
async create(userId: string, dto: CreateBookingDto) {
  const startTime = new Date(dto.startTime);
  const endTime = new Date(dto.endTime);

  if (
    isNaN(startTime.getTime()) ||
    isNaN(endTime.getTime()) ||
    startTime <= new Date() ||
    endTime <= startTime
  ) {
    throw new BadRequestException(
      'Booking must have a future start time and a valid end time',
    );
  }

  return this.prisma.$transaction(async (tx) => {
    // Lock this bay so concurrent bookings cannot exceed its capacity.
    await tx.$queryRaw`
      SELECT "id"
      FROM "EquipmentBay"
      WHERE "id" = ${dto.equipmentBayId}
      FOR UPDATE
    `;

    const bay = await tx.equipmentBay.findUnique({
      where: { id: dto.equipmentBayId },
      include: {
        equipment: {
          include: { hub: true },
        },
      },
    });

    if (!bay || !bay.equipment.hub.isActive) {
      throw new NotFoundException('Available equipment bay not found');
    }

    if (bay.equipment.status !== 'AVAILABLE') {
      throw new BadRequestException('Equipment is not available');
    }

    const conflictingBooking = await tx.booking.findFirst({
      where: {
        equipmentBayId: dto.equipmentBayId,
        status: { in: ['PENDING', 'CONFIRMED', 'ACTIVE'] },
        startTime: { lt: endTime },
        endTime: { gt: startTime },
      },
    });

    if (conflictingBooking) {
      throw new ConflictException(
        'This equipment bay is already booked for the selected time',
      );
    }

    const durationHours =
      (endTime.getTime() - startTime.getTime()) /
      (1000 * 60 * 60);

    const energyRequiredWh = Math.ceil(
      bay.equipment.powerWatts * durationHours,
    );

    if (bay.availableCapacityWh < energyRequiredWh) {
      throw new BadRequestException(
        `Insufficient energy capacity. Required: ${energyRequiredWh}Wh; available: ${bay.availableCapacityWh}Wh`,
      );
    }

    const tariff = await tx.tariff.findFirst({
      where: {
        hubId: bay.equipment.hubId,
        isActive: true,
        effectiveFrom: { lte: startTime },
        OR: [
          { effectiveUntil: null },
          { effectiveUntil: { gt: startTime } },
        ],
      },
      orderBy: { effectiveFrom: 'desc' },
    });

    if (!tariff) {
      throw new BadRequestException(
        'No active tariff is available for this booking time',
      );
    }

    const energyKwh = energyRequiredWh / 1000;
    const energyCost = energyKwh * Number(tariff.pricePerKwh);

    const estimatedCost = Number(
      (energyCost + Number(tariff.serviceFee)).toFixed(2),
    );

    await tx.equipmentBay.update({
  where: { id: bay.id },
  data: {
    availableCapacityWh: {
      decrement: energyRequiredWh,
    },
  },
});

    return tx.booking.create({
      data: {
        userId,
        equipmentBayId: dto.equipmentBayId,
        startTime,
        endTime,
        energyRequiredWh,
        estimatedCost,
        status: 'PENDING',
      },
      include: {
        equipmentBay: {
          include: {
            equipment: {
              include: { hub: true },
            },
          },
        },
      },
    });
  });
}

async findMyBookings(userId: string) {
    return this.prisma.booking.findMany({
      where: {
        userId,
      },
      include: {
        equipmentBay: {
          include: {
            equipment: {
              include: {
                hub: {
                  select: {
                    id: true,
                    name: true,
                    address: true,
                    county: true,
                  },
                },
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findOperatorBookings(userId: string, role: string) {
  if (!['ADMIN', 'OPERATOR'].includes(role)) {
    throw new ForbiddenException(
      'You are not allowed to view operational bookings',
    );
  }

  return this.prisma.booking.findMany({
    where:
      role === 'ADMIN'
        ? {}
        : {
            equipmentBay: {
              equipment: {
                hub: {
                  operatorId: userId,
                },
              },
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
      equipmentBay: {
        include: {
          equipment: true,
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  });
}

  

async cancelMyBooking(userId: string, bookingId: string) {
  return this.prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({
      where: { id: bookingId },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    if (booking.userId !== userId) {
      throw new ForbiddenException(
        'You can only cancel your own bookings',
      );
    }

    if (!['PENDING', 'CONFIRMED'].includes(booking.status)) {
      throw new BadRequestException(
        `You cannot cancel a booking with status ${booking.status}`,
      );
    }

    const result = await tx.booking.updateMany({
      where: {
        id: bookingId,
        userId,
        status: {
          in: ['PENDING', 'CONFIRMED'],
        },
      },
      data: {
        status: BookingStatus.CANCELLED,
      },
    });

    if (result.count !== 1) {
      throw new ConflictException(
        'This booking has already been updated',
      );
    }

    if (booking.energyRequiredWh !== null) {
      await tx.equipmentBay.update({
        where: { id: booking.equipmentBayId },
        data: {
          availableCapacityWh: {
            increment: booking.energyRequiredWh,
          },
        },
      });
    }

    return tx.booking.findUnique({
      where: { id: bookingId },
    });
  });
}  async updateStatus(
  operatorId: string,
  bookingId: string,
  dto: UpdateBookingStatusDto,
) {
  return this.prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({
      where: { id: bookingId },
      include: {
        equipmentBay: {
          include: {
            equipment: {
              include: { hub: true },
            },
          },
        },
      },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    if (booking.equipmentBay.equipment.hub.operatorId !== operatorId) {
      throw new ForbiddenException(
        'You can only manage bookings for your own hubs',
      );
    }

    const allowedTransitions: Record<string, string[]> = {
      PENDING: ['CONFIRMED', 'REJECTED'],
      CONFIRMED: ['ACTIVE', 'CANCELLED'],
      ACTIVE: ['COMPLETED'],
      COMPLETED: [],
      CANCELLED: [],
      REJECTED: [],
    };

    if (!allowedTransitions[booking.status]?.includes(dto.status)) {
      throw new BadRequestException(
        `Cannot change booking status from ${booking.status} to ${dto.status}`,
      );
    }

    const shouldRestoreCapacity =
      dto.status === 'REJECTED' || dto.status === 'CANCELLED';

    if (shouldRestoreCapacity && booking.energyRequiredWh !== null) {
      await tx.equipmentBay.update({
        where: { id: booking.equipmentBayId },
        data: {
          availableCapacityWh: {
            increment: booking.energyRequiredWh,
          },
        },
      });
    }

    return tx.booking.update({
      where: { id: bookingId },
      data: { status: dto.status as BookingStatus },
    });
  });
}
}
