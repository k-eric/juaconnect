import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { CreateTariffDto } from './dto/create-tariff.dto';
import { UpdateTariffDto } from './dto/update-tariff.dto';

@Injectable()
export class TariffsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, hubId: string, dto: CreateTariffDto) {
    const hub = await this.prisma.hub.findUnique({
      where: { id: hubId },
    });

    if (!hub) {
      throw new NotFoundException('Hub not found');
    }

    if (hub.operatorId !== userId) {
      throw new ForbiddenException(
        'You can only create tariffs for your own hubs',
      );
    }

    const effectiveFrom = dto.effectiveFrom
      ? new Date(dto.effectiveFrom)
      : new Date();

    const effectiveUntil = dto.effectiveUntil
      ? new Date(dto.effectiveUntil)
      : null;

    if (effectiveUntil && effectiveUntil <= effectiveFrom) {
      throw new BadRequestException(
        'Effective end date must be after the start date',
      );
    }

    return this.prisma.tariff.create({
      data: {
        name: dto.name,
        pricePerKwh: dto.pricePerKwh,
        serviceFee: dto.serviceFee ?? 0,
        effectiveFrom,
        effectiveUntil,
        hubId,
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

    return this.prisma.tariff.findMany({
      where: {
        hubId,
        isActive: true,
      },
      orderBy: {
        effectiveFrom: 'desc',
      },
    });
  }

  async findOne(tariffId: string) {
    const tariff = await this.prisma.tariff.findUnique({
      where: { id: tariffId },
      include: {
        hub: {
          select: {
            id: true,
            name: true,
            isActive: true,
          },
        },
      },
    });

    if (!tariff || !tariff.isActive || !tariff.hub.isActive) {
      throw new NotFoundException('Tariff not found');
    }

    return tariff;
  }

  async update(
    userId: string,
    tariffId: string,
    dto: UpdateTariffDto,
  ) {
    const tariff = await this.prisma.tariff.findUnique({
      where: { id: tariffId },
      include: { hub: true },
    });

    if (!tariff) {
      throw new NotFoundException('Tariff not found');
    }

    if (tariff.hub.operatorId !== userId) {
      throw new ForbiddenException(
        'You can only update tariffs for your own hubs',
      );
    }

    const effectiveFrom = dto.effectiveFrom
      ? new Date(dto.effectiveFrom)
      : tariff.effectiveFrom;

    const effectiveUntil =
      dto.effectiveUntil !== undefined
        ? dto.effectiveUntil
          ? new Date(dto.effectiveUntil)
          : null
        : tariff.effectiveUntil;

    if (effectiveUntil && effectiveUntil <= effectiveFrom) {
      throw new BadRequestException(
        'Effective end date must be after the start date',
      );
    }

    return this.prisma.tariff.update({
      where: { id: tariffId },
      data: {
        name: dto.name,
        pricePerKwh: dto.pricePerKwh,
        serviceFee: dto.serviceFee,
        effectiveFrom,
        effectiveUntil,
        isActive: dto.isActive,
      },
    });
  }
}