import { Test, TestingModule } from '@nestjs/testing';
import { BatteryLoansController } from './battery-loans.controller';
import { BatteryLoansService } from './battery-loans.service';

describe('BatteryLoansController', () => {
  let controller: BatteryLoansController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BatteryLoansController],
      providers: [
        {
          provide: BatteryLoansService,
          useValue: {},
        },
      ],
    }).compile();

    controller = module.get<BatteryLoansController>(BatteryLoansController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
