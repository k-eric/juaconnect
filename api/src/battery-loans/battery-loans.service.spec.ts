import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { BatteryLoansService } from './battery-loans.service';
import { PrismaService } from '../prisma/prisma.service';

describe('BatteryLoansService', () => {
  let service: BatteryLoansService;

  const mockPrisma = {
    hub: {
      findUnique: jest.fn(),
    },
    batteryLoan: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BatteryLoansService,
        {
          provide: PrismaService,
          useValue: mockPrisma,
        },
      ],
    }).compile();

    service = module.get<BatteryLoansService>(BatteryLoansService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should reject a loan request when the hub does not exist', async () => {
      mockPrisma.hub.findUnique.mockResolvedValue(null);

      await expect(
        service.create('customer-id', {
          hubId: 'hub-id',
          batteryModel: 'RPL12V100',
          capacityWh: 1280,
        }),
      ).rejects.toThrow(NotFoundException);

      expect(mockPrisma.batteryLoan.create).not.toHaveBeenCalled();
    });

    it('should reject a loan request when the hub is inactive', async () => {
      mockPrisma.hub.findUnique.mockResolvedValue({
        id: 'hub-id',
        isActive: false,
      });

      await expect(
        service.create('customer-id', {
          hubId: 'hub-id',
          batteryModel: 'RPL12V100',
          capacityWh: 1280,
        }),
      ).rejects.toThrow(BadRequestException);

      expect(mockPrisma.batteryLoan.create).not.toHaveBeenCalled();
    });
    describe('approveLoan', () => {
    const loan = {
      id: 'loan-id',
      status: 'REQUESTED',
      hub: {
        operatorId: 'operator-id',
      },
    };

    const approvalDto = {
      dailyRate: 50,
      dueAt: '2026-12-10T10:00:00.000Z',
    };

    it('should approve a requested loan', async () => {
      mockPrisma.batteryLoan.findUnique.mockResolvedValue(loan);
      mockPrisma.batteryLoan.update.mockResolvedValue({
        ...loan,
        status: 'APPROVED',
      });

      await service.approveLoan('operator-id', 'loan-id', approvalDto);

      expect(mockPrisma.batteryLoan.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'loan-id' },
          data: expect.objectContaining({
            status: 'APPROVED',
            dailyRate: 50,
            dueAt: new Date(approvalDto.dueAt),
          }),
        }),
      );
    });

    it('should forbid another operator from approving the loan', async () => {
      mockPrisma.batteryLoan.findUnique.mockResolvedValue(loan);

      await expect(
        service.approveLoan('another-operator', 'loan-id', approvalDto),
      ).rejects.toThrow(ForbiddenException);

      expect(mockPrisma.batteryLoan.update).not.toHaveBeenCalled();
    });

    it('should reject approval when the loan is not REQUESTED', async () => {
      mockPrisma.batteryLoan.findUnique.mockResolvedValue({
        ...loan,
        status: 'APPROVED',
      });

      await expect(
        service.approveLoan('operator-id', 'loan-id', approvalDto),
      ).rejects.toThrow(BadRequestException);

      expect(mockPrisma.batteryLoan.update).not.toHaveBeenCalled();
    });
  });
  });

  describe('rejectLoan', () => {
    it('should reject a requested loan', async () => {
      mockPrisma.batteryLoan.findUnique.mockResolvedValue({
        id: 'loan-id',
        status: 'REQUESTED',
        hub: { operatorId: 'operator-id' },
      });

      mockPrisma.batteryLoan.update.mockResolvedValue({
        id: 'loan-id',
        status: 'REJECTED',
      });

      await service.rejectLoan('operator-id', 'loan-id');

      expect(mockPrisma.batteryLoan.update).toHaveBeenCalledWith({
        where: { id: 'loan-id' },
        data: { status: 'REJECTED' },
      });
    });

  describe('activateLoan', () => {
    it('should activate an approved loan', async () => {
      mockPrisma.batteryLoan.findUnique.mockResolvedValue({
        id: 'loan-id',
        status: 'APPROVED',
        hub: { operatorId: 'operator-id' },
      });

      mockPrisma.batteryLoan.update.mockResolvedValue({
        id: 'loan-id',
        status: 'ACTIVE',
      });

      await service.activateLoan('operator-id', 'loan-id');

      expect(mockPrisma.batteryLoan.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'loan-id' },
          data: expect.objectContaining({
            status: 'ACTIVE',
            activatedAt: expect.any(Date),
          }),
        }),
      );
    });

    it('should reject activation when the loan is not approved', async () => {
      mockPrisma.batteryLoan.findUnique.mockResolvedValue({
        id: 'loan-id',
        status: 'REQUESTED',
        hub: { operatorId: 'operator-id' },
      });

      await expect(
        service.activateLoan('operator-id', 'loan-id'),
      ).rejects.toThrow(BadRequestException);

      expect(mockPrisma.batteryLoan.update).not.toHaveBeenCalled();
    });
  });

  describe('returnLoan', () => {
    it('should calculate overdue fees when a battery is returned late', async () => {
      const dueAt = new Date(Date.now() - 48 * 60 * 60 * 1000);

      mockPrisma.batteryLoan.findUnique.mockResolvedValue({
        id: 'loan-id',
        status: 'ACTIVE',
        dueAt,
        dailyRate: 50,
        hub: { operatorId: 'operator-id' },
      });

      mockPrisma.batteryLoan.update.mockResolvedValue({
        id: 'loan-id',
        status: 'RETURNED',
        overdueFee: 100,
      });

      await service.returnLoan('operator-id', 'loan-id');

      expect(mockPrisma.batteryLoan.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'loan-id' },
          data: expect.objectContaining({
            status: 'RETURNED',
            overdueFee: 100,
            returnedAt: expect.any(Date),
          }),
        }),
      );
    });

    it('should charge no overdue fee when a battery is returned early', async () => {
      const dueAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

      mockPrisma.batteryLoan.findUnique.mockResolvedValue({
        id: 'loan-id',
        status: 'ACTIVE',
        dueAt,
        dailyRate: 50,
        hub: { operatorId: 'operator-id' },
      });

      mockPrisma.batteryLoan.update.mockResolvedValue({
        id: 'loan-id',
        status: 'RETURNED',
        overdueFee: 0,
      });

      await service.returnLoan('operator-id', 'loan-id');

      expect(mockPrisma.batteryLoan.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            status: 'RETURNED',
            overdueFee: 0,
          }),
        }),
      );
    });
  });
});
});