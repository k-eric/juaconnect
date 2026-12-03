import { Test, TestingModule } from '@nestjs/testing';
import { SavedHubsController } from './saved-hubs.controller';
import { SavedHubsService } from './saved-hubs.service';

describe('SavedHubsController', () => {
  let controller: SavedHubsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SavedHubsController],
      providers: [
        {
          provide: SavedHubsService,
          useValue: {},
        },
      ],
    }).compile();

    controller = module.get<SavedHubsController>(SavedHubsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
