
import {
  Injectable,
  ForbiddenException,
  NotFoundException,
    BadRequestException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { CreateEquipmentDto } from './dto/create-equipment.dto';
import { UpdateEquipmentDto } from './dto/update-equipment.dto';
import { UpdateBayCapacityDto } from './dto/update-bay-capacity.dto';

@Injectable()
export class EquipmentService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, hubId: string, dto: CreateEquipmentDto) {
    const hub = await this.prisma.hub.findUnique({
      where: { id: hubId },
    });

    if (!hub) {
      throw new NotFoundException('Hub not found');
    }

    if (hub.operatorId !== userId) {
      throw new ForbiddenException(
        'You can only add equipment to your own hubs',
      );
    }

    const quantity = dto.quantity ?? 1;

return this.prisma.equipment.create({
  data: {
    ...dto,
    hubId,
    bays: {
      create: Array.from({ length: quantity }, (_, index) => ({
        bayNumber: index + 1,
      })),
    },
  },
  include: {
    bays: true,
  },
});
  }

  async findAll(hubId: string) {
    const hub = await this.prisma.hub.findUnique({
      where: { id: hubId },
    });

    if (!hub || !hub.isActive) {
      throw new NotFoundException('Hub not found');
    }

    return this.prisma.equipment.findMany({
  where: { hubId },
  include: {
    bays: true,
  },
  orderBy: { createdAt: 'desc' },
});
  }

  async findOne(equipmentId: string) {
    const equipment = await this.prisma.equipment.findUnique({
      where: { id: equipmentId },
    });

    if (!equipment) {
      throw new NotFoundException('Equipment not found');
    }

    return equipment;
  }

  async update(
    userId: string,
    equipmentId: string,
    dto: UpdateEquipmentDto,
  ) {
    const equipment = await this.prisma.equipment.findUnique({
      where: { id: equipmentId },
      include: { hub: true },
    });

    if (!equipment) {
      throw new NotFoundException('Equipment not found');
    }

    if (equipment.hub.operatorId !== userId) {
      throw new ForbiddenException(
        'You can only update equipment in your own hubs',
      );
    }

    return this.prisma.equipment.update({
      where: { id: equipmentId },
      data: dto,
    });
  }

  async updateBayCapacity(
  userId: string,
  bayId: string,
  dto: UpdateBayCapacityDto,
) {
  const bay = await this.prisma.equipmentBay.findUnique({
    where: { id: bayId },
    include: {
      equipment: {
        include: { hub: true },
      },
    },
  });

  if (!bay) {
    throw new NotFoundException('Equipment bay not found');
  }

  if (bay.equipment.hub.operatorId !== userId) {
    throw new ForbiddenException(
      'You can only update capacity in your own hubs',
    );
  }

  const ratedCapacity = bay.equipment.capacityWh;

  if (
    ratedCapacity !== null &&
    dto.availableCapacityWh > ratedCapacity
  ) {
    throw new BadRequestException(
      'Available capacity cannot exceed the equipment rated capacity',
    );
  }

  return this.prisma.equipmentBay.update({
    where: { id: bayId },
    data: {
      availableCapacityWh: dto.availableCapacityWh,
    },
  });
}

  async remove(userId: string, equipmentId: string) {
    const equipment = await this.prisma.equipment.findUnique({
      where: { id: equipmentId },
      include: { hub: true },
    });

    if (!equipment) {
      throw new NotFoundException('Equipment not found');
    }

    if (equipment.hub.operatorId !== userId) {
      throw new ForbiddenException(
        'You can only delete equipment in your own hubs',
      );
    }

    return this.prisma.equipment.delete({
      where: { id: equipmentId },
    });
  }
}
