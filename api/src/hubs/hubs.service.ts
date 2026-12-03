import {
  Injectable,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { CreateHubDto } from './dto/create-hub.dto';
import { UpdateHubDto } from './dto/update-hub.dto';

@Injectable()
export class HubsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateHubDto) {
    const operator = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true },
    });

    if (
  !operator ||
  !['OPERATOR', 'ADMIN'].includes(operator.role)
) {
      throw new ForbiddenException(
        'Only registered operators can create hubs',
      );
    }

    return this.prisma.hub.create({
      data: {
        ...dto,
        operatorId: userId,
      },
    });
  }

  async findAll() {
    return this.prisma.hub.findMany({
      where: { isActive: true },
      include: {
  equipment: {
    include: {
      bays: true,
    },
  },
  tariffs: { where: { isActive: true } },
},
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
  const hub = await this.prisma.hub.findFirst({
    where: { id, isActive: true },
    include: {
      equipment: {
        include: {
          bays: true,
        },
      },
      tariffs: { where: { isActive: true } },
    },
  });

  if (!hub) {
    throw new NotFoundException('Hub not found');
  }

  return hub;
}

  async findMyHubs(userId: string) {
  const user = await this.prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });

  if (!user) {
    throw new ForbiddenException('User not found');
  }

  return this.prisma.hub.findMany({
    where: user.role === 'ADMIN' ? {} : { operatorId: userId },
    include: {
      equipment: {
        include: {
          bays: true,
        },
      },
      tariffs: true,
    },
    orderBy: { createdAt: 'desc' },
  });
}

  async update(userId: string, hubId: string, dto: UpdateHubDto) {
  const user = await this.prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });

  if (!user) {
    throw new ForbiddenException('User not found');
  }

  const hub = await this.prisma.hub.findUnique({
    where: { id: hubId },
  });

  if (!hub) {
    throw new NotFoundException('Hub not found');
  }

  if (user.role !== 'ADMIN' && hub.operatorId !== userId) {
    throw new ForbiddenException(
      'You can only update your own hubs',
    );
  }

  return this.prisma.hub.update({
    where: { id: hubId },
    data: dto,
  });
}

  async setHubStatus(hubId: string, isActive: boolean) {
    const hub = await this.prisma.hub.findUnique({
      where: { id: hubId },
    });

    if (!hub) {
      throw new NotFoundException('Hub not found');
    }

    return this.prisma.hub.update({
      where: { id: hubId },
      data: { isActive },
    });
  }
}
