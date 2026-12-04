
import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { PrismaService } from '../prisma/prisma.service';

describe('BookingsService', () => {
  let service: BookingsService;

  const mockPrisma = {
    $transaction: jest.fn(),
    $queryRaw: jest.fn(),
    booking: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    equipmentBay: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    tariff: {
      findFirst: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BookingsService,
        {
          provide: PrismaService,
          useValue: mockPrisma,
        },
      ],
    }).compile();

    service = module.get<BookingsService>(BookingsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should reject a booking with an invalid time range', async () => {
      await expect(
        service.create('customer-id', {
          equipmentBayId: 'bay-id',
          startTime: '2020-01-01T09:00:00Z',
          endTime: '2020-01-01T10:00:00Z',
        }),
      ).rejects.toThrow(BadRequestException);

      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });
  });it('should reject a booking when available energy capacity is insufficient', async () => {
  const startTime = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const endTime = new Date(startTime.getTime() + 2 * 60 * 60 * 1000);

  const tx = {
    $queryRaw: jest.fn(),
    equipmentBay: {
      findUnique: jest.fn().mockResolvedValue({
        id: 'bay-id',
        equipmentId: 'equipment-id',
        availableCapacityWh: 100,
        equipment: {
          powerWatts: 500,
          status: 'AVAILABLE',
          hubId: 'hub-id',
          hub: { isActive: true },
        },
      }),
      update: jest.fn(),
    },
    booking: {
      findFirst: jest.fn().mockResolvedValue(null),
    },
    tariff: {
      findFirst: jest.fn(),
    },
  };

  mockPrisma.$transaction.mockImplementation(async (callback) =>
    callback(tx),
  );

  await expect(
    service.create('customer-id', {
      equipmentBayId: 'bay-id',
      startTime: startTime.toISOString(),
      endTime: endTime.toISOString(),
    }),
  ).rejects.toThrow(BadRequestException);

  expect(tx.equipmentBay.update).not.toHaveBeenCalled();
  expect(tx.tariff.findFirst).not.toHaveBeenCalled();
});


it('should create a booking and deduct the required energy capacity', async () => {
  const startTime = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const endTime = new Date(startTime.getTime() + 2 * 60 * 60 * 1000);

  const tx = {
    $queryRaw: jest.fn(),
    equipmentBay: {
      findUnique: jest.fn().mockResolvedValue({
        id: 'bay-id',
        equipmentId: 'equipment-id',
        availableCapacityWh: 5000,
        equipment: {
          powerWatts: 500,
          status: 'AVAILABLE',
          hubId: 'hub-id',
          hub: { isActive: true },
        },
      }),
      update: jest.fn().mockResolvedValue({}),
    },
    booking: {
      findFirst: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockResolvedValue({
        id: 'new-booking-id',
        energyRequiredWh: 1000,
        estimatedCost: 45,
        status: 'PENDING',
      }),
    },
    tariff: {
      findFirst: jest.fn().mockResolvedValue({
        pricePerKwh: 30,
        serviceFee: 15,
      }),
    },
  };

  mockPrisma.$transaction.mockImplementation(async (callback) =>
    callback(tx),
  );

  const result = await service.create('customer-id', {
    equipmentBayId: 'bay-id',
    startTime: startTime.toISOString(),
    endTime: endTime.toISOString(),
  });

  expect(result).toMatchObject({
    id: 'new-booking-id',
    energyRequiredWh: 1000,
    estimatedCost: 45,
    status: 'PENDING',
  });

  expect(tx.equipmentBay.update).toHaveBeenCalledWith({
    where: { id: 'bay-id' },
    data: {
      availableCapacityWh: { decrement: 1000 },
    },
  });

  expect(tx.booking.create).toHaveBeenCalled();
});

  it('should reject a booking when the equipment bay is already booked', async () => {
  const startTime = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const endTime = new Date(startTime.getTime() + 2 * 60 * 60 * 1000);

  const tx = {
    $queryRaw: jest.fn(),
    equipmentBay: {
      findUnique: jest.fn().mockResolvedValue({
        id: 'bay-id',
        availableCapacityWh: 5000,
        equipmentId: 'equipment-id',
        equipment: {
          powerWatts: 500,
          status: 'AVAILABLE',
          hubId: 'hub-id',
          hub: { isActive: true },
        },
      }),
      update: jest.fn(),
    },
    booking: {
      findFirst: jest.fn().mockResolvedValue({
        id: 'existing-booking',
      }),
    },
    tariff: {
      findFirst: jest.fn(),
    },
  };

  mockPrisma.$transaction.mockImplementation(async (callback) =>
    callback(tx),
  );

  await expect(
    service.create('customer-id', {
      equipmentBayId: 'bay-id',
      startTime: startTime.toISOString(),
      endTime: endTime.toISOString(),
    }),
  ).rejects.toThrow(ConflictException);

  expect(tx.equipmentBay.update).not.toHaveBeenCalled();
  expect(tx.tariff.findFirst).not.toHaveBeenCalled();
});


describe('cancelMyBooking', () => {
    const booking = {
      id: 'booking-id',
      userId: 'customer-id',
      equipmentBayId: 'bay-id',
      energyRequiredWh: 1000,
      status: 'PENDING',
    };

    it('should cancel a customer booking and restore energy capacity', async () => {
      const tx = {
        booking: {
          findUnique: jest
            .fn()
            .mockResolvedValueOnce(booking)
            .mockResolvedValueOnce({
              ...booking,
              status: 'CANCELLED',
            }),
          updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        },
        equipmentBay: {
          update: jest.fn().mockResolvedValue({}),
        },
      };

      mockPrisma.$transaction.mockImplementation(async (callback) =>
        callback(tx),
      );

      const result = await service.cancelMyBooking(
        'customer-id',
        'booking-id',
      );

      expect(result.status).toBe('CANCELLED');

      expect(tx.booking.updateMany).toHaveBeenCalledWith({
        where: {
          id: 'booking-id',
          userId: 'customer-id',
          status: {
            in: ['PENDING', 'CONFIRMED'],
          },
        },
        data: {
          status: 'CANCELLED',
        },
      });

      expect(tx.equipmentBay.update).toHaveBeenCalledWith({
        where: { id: 'bay-id' },
        data: {
          availableCapacityWh: {
            increment: 1000,
          },
        },
      });
    });

    it('should reject cancellation when the booking does not exist', async () => {
      const tx = {
        booking: {
          findUnique: jest.fn().mockResolvedValue(null),
        },
      };

      mockPrisma.$transaction.mockImplementation(async (callback) =>
        callback(tx),
      );

      await expect(
        service.cancelMyBooking('customer-id', 'booking-id'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should prevent customers from cancelling another customer booking', async () => {
      const tx = {
        booking: {
          findUnique: jest.fn().mockResolvedValue({
            ...booking,
            userId: 'another-customer-id',
          }),
        },
      };

      mockPrisma.$transaction.mockImplementation(async (callback) =>
        callback(tx),
      );

      await expect(
        service.cancelMyBooking('customer-id', 'booking-id'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should reject cancellation of completed or active bookings', async () => {
      const tx = {
        booking: {
          findUnique: jest.fn().mockResolvedValue({
            ...booking,
            status: 'COMPLETED',
          }),
        },
      };

      mockPrisma.$transaction.mockImplementation(async (callback) =>
        callback(tx),
      );

      await expect(
        service.cancelMyBooking('customer-id', 'booking-id'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should prevent double cancellation and capacity restoration', async () => {
      const tx = {
        booking: {
          findUnique: jest.fn().mockResolvedValue(booking),
          updateMany: jest.fn().mockResolvedValue({ count: 0 }),
        },
        equipmentBay: {
          update: jest.fn(),
        },
      };

      mockPrisma.$transaction.mockImplementation(async (callback) =>
        callback(tx),
      );

      await expect(
        service.cancelMyBooking('customer-id', 'booking-id'),
      ).rejects.toThrow(ConflictException);

      expect(tx.equipmentBay.update).not.toHaveBeenCalled();
    });
  });describe('updateStatus', () => {
    it('should reject an update for a booking that does not exist', async () => {
      mockPrisma.$transaction.mockImplementation(async (callback) =>
        callback({
          booking: {
            findUnique: jest.fn().mockResolvedValue(null),
          },
        }),
      );

      await expect(
        service.updateStatus('operator-id', 'booking-id', {
          status: 'CONFIRMED',
        }),
      ).rejects.toThrow(NotFoundException);
    });
    it('should restore energy capacity when an operator rejects a booking', async () => {
  const booking = {
    id: 'booking-id',
    userId: 'customer-id',
    equipmentBayId: 'bay-id',
    energyRequiredWh: 1000,
    status: 'PENDING',
    equipmentBay: {
      equipment: {
        hub: {
          operatorId: 'operator-id',
        },
      },
    },
  };

  const tx = {
    booking: {
      findUnique: jest.fn().mockResolvedValue(booking),
      update: jest.fn().mockResolvedValue({
        ...booking,
        status: 'REJECTED',
      }),
    },
    equipmentBay: {
      update: jest.fn().mockResolvedValue({}),
    },
  };

  mockPrisma.$transaction.mockImplementation(async (callback) =>
    callback(tx),
  );

  await service.updateStatus('operator-id', 'booking-id', {
    status: 'REJECTED',
  });

  expect(tx.equipmentBay.update).toHaveBeenCalledWith({
    where: { id: 'bay-id' },
    data: {
      availableCapacityWh: {
        increment: 1000,
      },
    },
  });

  expect(tx.booking.update).toHaveBeenCalled();
});
it('should prevent an operator from managing another operator bookings', async () => {
  const tx = {
    booking: {
      findUnique: jest.fn().mockResolvedValue({
        id: 'booking-id',
        status: 'PENDING',
        equipmentBay: {
          equipment: {
            hub: {
              operatorId: 'different-operator-id',
            },
          },
        },
      }),
      update: jest.fn(),
    },
    equipmentBay: {
      update: jest.fn(),
    },
  };

  mockPrisma.$transaction.mockImplementation(async (callback) =>
    callback(tx),
  );

  await expect(
    service.updateStatus('operator-id', 'booking-id', {
      status: 'CONFIRMED',
    }),
  ).rejects.toThrow(ForbiddenException);

  expect(tx.booking.update).not.toHaveBeenCalled();
  expect(tx.equipmentBay.update).not.toHaveBeenCalled();
});
  });
});
