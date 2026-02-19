/**
 * Shift Service — Phase B real implementation tests
 * Source: F-015 (Cash Register Shift Management)
 * Entities: Shift, Transaction
 * Endpoints: EP-038..EP-042
 * Flow: UF-007
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { shiftService } from '@/services/shiftService';
import { ShiftStatus } from '@/types/enums';

// Mock db module
vi.mock('@/db/database', () => ({
  db: {
    shifts: {
      add: vi.fn(),
      get: vi.fn(),
      update: vi.fn(),
      where: vi.fn(),
    },
    transactions: {
      where: vi.fn(),
    },
  },
}));

// Mock stores
vi.mock('@/stores/shiftStore', () => ({
  useShiftStore: {
    getState: vi.fn().mockReturnValue({
      setActiveShift: vi.fn(),
    }),
  },
}));

import { db } from '@/db/database';
import { useShiftStore } from '@/stores/shiftStore';

describe('shiftService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useShiftStore.getState).mockReturnValue({
      activeShift: null,
      setActiveShift: vi.fn(),
      updateShiftTotals: vi.fn(),
    } as any);
  });

  describe('openShift', () => {
    beforeEach(() => {
      // Default: no existing open shift
      const mockFirst = vi.fn().mockResolvedValue(null);
      const mockEquals = vi.fn().mockReturnValue({ first: mockFirst });
      const mockToArray = vi.fn().mockResolvedValue([]);

      vi.mocked(db.shifts.where).mockReturnValue({
        equals: mockEquals,
      } as any);

      // Also handle the fallback check
      vi.mocked(db.shifts.where).mockImplementation((key: any) => {
        if (key === 'cashierId') {
          return {
            equals: vi.fn().mockReturnValue({
              toArray: mockToArray,
            }),
          } as any;
        }
        // Compound key check
        return {
          equals: mockEquals.mockReturnValue({
            first: mockFirst.mockRejectedValue(new Error('compound key not found')),
          }),
        } as any;
      });

      vi.mocked(db.shifts.add).mockResolvedValue('shf-1' as any);
    });

    // F-015 AC: Cashier enters opening cash balance and confirms to start shift
    it('should open a new shift with opening balance', async () => {
      const result = await shiftService.openShift('u1', 200000);

      expect(result.status).toBe(ShiftStatus.Open);
      expect(result.openingBalance).toBe(200000);
      expect(result.cashierId).toBe('u1');
      expect(result.shiftNumber).toMatch(/^SHF-/);
    });

    // Shift should initialize all counters to zero
    it('should initialize all counters to zero', async () => {
      const result = await shiftService.openShift('u1', 200000);

      expect(result.cashSalesTotal).toBe(0);
      expect(result.digitalSalesTotal).toBe(0);
      expect(result.totalRevenue).toBe(0);
      expect(result.transactionCount).toBe(0);
      expect(result.voidCount).toBe(0);
      expect(result.voidTotal).toBe(0);
      expect(result.discountTotal).toBe(0);
    });

    // Should set shift in Zustand store
    it('should set active shift in store', async () => {
      const setActiveShift = vi.fn();
      vi.mocked(useShiftStore.getState).mockReturnValue({
        activeShift: null,
        setActiveShift,
        updateShiftTotals: vi.fn(),
      } as any);

      await shiftService.openShift('u1', 200000);

      expect(setActiveShift).toHaveBeenCalledWith(
        expect.objectContaining({
          status: ShiftStatus.Open,
          openingBalance: 200000,
        }),
      );
    });

    // F-015 BR: Only one active shift per cashier at a time
    it('should reject opening a shift if one is already open', async () => {
      vi.mocked(db.shifts.where).mockImplementation((key: any) => {
        if (key === 'cashierId') {
          return {
            equals: vi.fn().mockReturnValue({
              toArray: vi.fn().mockResolvedValue([]),
            }),
          } as any;
        }
        // Compound key - return existing open shift
        return {
          equals: vi.fn().mockReturnValue({
            first: vi.fn().mockResolvedValue({
              id: 'shf-existing',
              status: ShiftStatus.Open,
            }),
          }),
        } as any;
      });

      await expect(shiftService.openShift('u1', 200000)).rejects.toThrow('Shift sudah dibuka');
    });
  });

  describe('closeShift', () => {
    const mockShift = {
      id: 'shf-1',
      shiftNumber: 'SHF-001',
      cashierId: 'u1',
      openingBalance: 200000,
      cashSalesTotal: 500000,
      digitalSalesTotal: 300000,
      totalRevenue: 800000,
      voidCount: 0,
      voidTotal: 0,
      discountTotal: 0,
      transactionCount: 15,
      status: ShiftStatus.Open,
      startTime: '2026-02-19T08:00:00Z',
      endTime: null,
      expectedCash: null,
      actualCash: null,
      discrepancy: null,
      closingNotes: null,
      createdAt: '2026-02-19T08:00:00Z',
      updatedAt: '2026-02-19T08:00:00Z',
    };

    beforeEach(() => {
      vi.mocked(db.shifts.get).mockResolvedValue({ ...mockShift } as any);
      vi.mocked(db.shifts.update).mockResolvedValue(1 as any);
    });

    // F-015 AC: System calculates and displays discrepancy
    it('should close shift with cash reconciliation', async () => {
      const result = await shiftService.closeShift('shf-1', 700000);

      expect(result.status).toBe(ShiftStatus.Closed);
      expect(result.endTime).toBeDefined();
      expect(result.expectedCash).toBe(700000); // 200000 + 500000
      expect(result.actualCash).toBe(700000);
      expect(result.discrepancy).toBe(0);
    });

    // F-015 BR: discrepancy = actual - expected
    it('should calculate discrepancy as actual minus expected', async () => {
      const result = await shiftService.closeShift('shf-1', 650000, 'Selisih karena kesalahan');

      expect(result.expectedCash).toBe(700000);
      expect(result.actualCash).toBe(650000);
      expect(result.discrepancy).toBe(-50000);
    });

    // F-015 AC: Closing notes stored
    it('should store closing notes', async () => {
      const result = await shiftService.closeShift('shf-1', 650000, 'Selisih karena kesalahan');

      expect(result.closingNotes).toBe('Selisih karena kesalahan');
    });

    // Should clear shift in Zustand store
    it('should clear active shift in store on close', async () => {
      const setActiveShift = vi.fn();
      vi.mocked(useShiftStore.getState).mockReturnValue({
        activeShift: null,
        setActiveShift,
        updateShiftTotals: vi.fn(),
      } as any);

      await shiftService.closeShift('shf-1', 700000);

      expect(setActiveShift).toHaveBeenCalledWith(null);
    });

    // F-015 BR: Cannot close non-existent shift
    it('should throw error for non-existent shift', async () => {
      vi.mocked(db.shifts.get).mockResolvedValue(undefined);

      await expect(shiftService.closeShift('shf-nonexistent', 700000))
        .rejects.toThrow('Shift not found');
    });

    // Close without notes when cash matches
    it('should close without notes when cash matches (null notes)', async () => {
      const result = await shiftService.closeShift('shf-1', 700000);

      expect(result.closingNotes).toBeNull();
      expect(result.discrepancy).toBe(0);
    });
  });

  describe('getShiftTransactions', () => {
    it('should return transactions for a given shift', async () => {
      const mockTxns = [
        { id: 'trx-1', shiftId: 'shf-1', grandTotal: 55500 },
        { id: 'trx-2', shiftId: 'shf-1', grandTotal: 30000 },
      ];
      vi.mocked(db.transactions.where).mockReturnValue({
        equals: vi.fn().mockReturnValue({
          toArray: vi.fn().mockResolvedValue(mockTxns),
        }),
      } as any);

      const result = await shiftService.getShiftTransactions('shf-1');
      expect(result).toHaveLength(2);
    });
  });
});
