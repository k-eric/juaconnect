import { Test, TestingModule } from '@nestjs/testing';
import { SavedHubsService } from './saved-hubs.service';
import { PrismaService } from '../prisma/prisma.service';

describe('SavedHubsService', () => {
  let service: SavedHubsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SavedHubsService,
        {
          provide: PrismaService,
          useValue: {},
        },
      ],
    }).compile();

    service = module.get<SavedHubsService>(SavedHubsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
