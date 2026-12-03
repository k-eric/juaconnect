import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SaveHubDto } from './dto/save-hub.dto';

@Injectable()
export class SavedHubsService {
  constructor(private readonly prisma: PrismaService) {}

  async saveHub(userId: string, dto: SaveHubDto) {
    const hub = await this.prisma.hub.findUnique({
      where: { id: dto.hubId },
    });

    if (!hub || !hub.isActive) {
      throw new NotFoundException('Active energy hub not found');
    }

    const existing = await this.prisma.savedHub.findUnique({
      where: {
        userId_hubId: {
          userId,
          hubId: dto.hubId,
        },
      },
    });

    if (existing) {
      throw new ConflictException('Hub is already saved');
    }

    return this.prisma.savedHub.create({
      data: {
        userId,
        hubId: dto.hubId,
      },
    });
  }

  async findMySavedHubs(userId: string) {
    return this.prisma.savedHub.findMany({
      where: { userId },
      include: {
        hub: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async removeSavedHub(userId: string, hubId: string) {
    const savedHub = await this.prisma.savedHub.findUnique({
      where: {
        userId_hubId: {
          userId,
          hubId,
        },
      },
    });

    if (!savedHub) {
      throw new NotFoundException('Saved hub not found');
    }

    return this.prisma.savedHub.delete({
      where: {
        userId_hubId: {
          userId,
          hubId,
        },
      },
    });
  }
}