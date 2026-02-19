/**
 * Payment Service — Phase B real implementation tests
 * Source: F-003 (Cashier & Payment), F-016 (PPN Config), F-017 (Void), F-018 (Discount)
 * Entities: Transaction, Order, VoidRecord, Discount, Settings
 * Endpoints: EP-043 (create transaction), EP-045 (detail), EP-046 (void)
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { paymentService } from '@/services/paymentService';

// Mock db module
vi.mock('@/db/database', () => ({
  db: {
    orders: { get: vi.fn() },
    diningTables: { get: vi.fn() },
    settings: { toArray: vi.fn() },
    transactions: { add: vi.fn() },
    shifts: { update: vi.fn() },
    transaction: vi.fn(),
  },
}));

// Mock stores
vi.mock('@/stores/shiftStore', () => ({
  useShiftStore: {
    getState: vi.fn(),
  },
}));

// Mock orderService
vi.mock('@/services/orderService', () => ({
  orderService: {
    markPaid: vi.fn(),
  },
}));

import { db } from '@/db/database';
import { useShiftStore } from '@/stores/shiftStore';

describe('paymentService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('calculateBreakdown (pure function)', () => {
    // F-003 AC: Payment screen shows subtotal, PPN %, PPN amount, and grand total
    it('should calculate subtotal after discount, PPN, and grand total', () => {
      const result = paymentService.calculateBreakdown(100000, 0, true, 11);
      expect(result.subtotalAfterDiscount).toBe(100000);
      expect(result.ppnAmount).toBe(11000);
      expect(result.grandTotal).toBe(111000);
    });

    // F-016 BR: PPN is calculated as: ppn_amount = subtotal * (ppn_rate / 100)
    it('should calculate PPN correctly as subtotalAfterDiscount * ppnRate / 100', () => {
      const result = paymentService.calculateBreakdown(200000, 0, true, 11);
      expect(result.ppnAmount).toBe(22000);
      expect(result.grandTotal).toBe(222000);
    });

    // F-018 BR: Discount applied BEFORE PPN: Grand Total = (Subtotal - Discount) + PPN
    it('should apply discount before PPN calculation', () => {
      const result = paymentService.calculateBreakdown(100000, 10000, true, 11);
      expect(result.subtotalAfterDiscount).toBe(90000);
      expect(result.ppnAmount).toBe(9900); // 90000 * 11%
      expect(result.grandTotal).toBe(99900);
    });

    // F-016 BR: PPN applies to all transactions when enabled
    it('should include PPN when enabled', () => {
      const result = paymentService.calculateBreakdown(50000, 0, true, 11);
      expect(result.ppnAmount).toBe(5500);
      expect(result.grandTotal).toBe(55500);
    });

    // F-016: PPN can be disabled
    it('should set PPN to 0 when disabled', () => {
      const result = paymentService.calculateBreakdown(50000, 0, false, 11);
      expect(result.ppnAmount).toBe(0);
      expect(result.grandTotal).toBe(50000);
    });

    it('should round PPN to nearest integer', () => {
      // 55555 * 11/100 = 6111.05 -> 6111
      const result = paymentService.calculateBreakdown(55555, 0, true, 11);
      expect(result.ppnAmount).toBe(6111);
    });
  });

  describe('processPayment', () => {
    const mockOrder = {
      id: 'ord-1',
      orderNumber: 'ORD-001',
      tableId: 'tbl-1',
      subtotal: 100000,
      discountId: null,
      discountAmount: 0,
    };

    const mockTable = { id: 'tbl-1', number: 5 };

    const mockSettings = {
      id: 'settings-1',
      ppnEnabled: true,
      ppnRate: 11,
    };

    const mockShift = {
      id: 'shf-1',
      cashierId: 'u1',
      cashSalesTotal: 0,
      digitalSalesTotal: 0,
      totalRevenue: 0,
      transactionCount: 0,
      discountTotal: 0,
    };

    beforeEach(() => {
      vi.mocked(db.orders.get).mockResolvedValue(mockOrder as any);
      vi.mocked(db.diningTables.get).mockResolvedValue(mockTable as any);
      vi.mocked(db.settings.toArray).mockResolvedValue([mockSettings] as any);
      vi.mocked(db.transaction).mockImplementation(async (_mode: any, _tables: any, fn: any) => fn());
      vi.mocked(db.transactions.add).mockResolvedValue('trx-1' as any);
      vi.mocked(db.shifts.update).mockResolvedValue(1 as any);

      vi.mocked(useShiftStore.getState).mockReturnValue({
        activeShift: mockShift,
        setActiveShift: vi.fn(),
        updateShiftTotals: vi.fn(),
      } as any);
    });

    // F-003 AC: Cashier can select payment method and input amount received
    it('should process cash payment with change calculation', async () => {
      const result = await paymentService.processPayment({
        orderId: 'ord-1',
        paymentMethod: 'Tunai',
        amountPaid: 120000,
      });

      expect(result.transaction.paymentMethod).toBe('Tunai');
      expect(result.transaction.grandTotal).toBe(111000);
      expect(result.changeAmount).toBe(9000);
    });

    // F-003 AC: Change is calculated against grand total (inclusive PPN)
    it('should calculate change as amountPaid - grandTotal', async () => {
      const result = await paymentService.processPayment({
        orderId: 'ord-1',
        paymentMethod: 'Tunai',
        amountPaid: 115000,
      });

      expect(result.changeAmount).toBe(115000 - 111000);
    });

    // F-003 BR: Transaction stores SPECIFIC payment method name
    it('should store specific payment method name (e.g., GoPay not Digital)', async () => {
      const result = await paymentService.processPayment({
        orderId: 'ord-1',
        paymentMethod: 'GoPay',
        amountPaid: 111000,
      });

      expect(result.transaction.paymentMethod).toBe('GoPay');
    });

    // F-003 BR: For digital payments, change is 0 when amount matches
    it('should set change to 0 for exact digital payment', async () => {
      const result = await paymentService.processPayment({
        orderId: 'ord-1',
        paymentMethod: 'QRIS',
        amountPaid: 111000,
      });

      expect(result.changeAmount).toBe(0);
    });

    // F-015 BR: Must have active shift to process payment
    it('should reject payment when no active shift exists', async () => {
      vi.mocked(useShiftStore.getState).mockReturnValue({
        activeShift: null,
        setActiveShift: vi.fn(),
        updateShiftTotals: vi.fn(),
      } as any);

      await expect(
        paymentService.processPayment({
          orderId: 'ord-1',
          paymentMethod: 'Tunai',
          amountPaid: 120000,
        })
      ).rejects.toThrow('No active shift');
    });

    // F-003 AC: Transaction with PPN breakdown
    it('should return transaction with PPN breakdown', async () => {
      const result = await paymentService.processPayment({
        orderId: 'ord-1',
        paymentMethod: 'Tunai',
        amountPaid: 120000,
      });

      expect(result.transaction.ppnRate).toBe(11);
      expect(result.transaction.ppnAmount).toBe(11000);
      expect(result.transaction.grandTotal).toBe(111000);
      expect(result.transaction.subtotalAfterDiscount).toBe(100000);
    });

    // F-018 AC: Payment shows discount breakdown
    it('should include discount info when discount is applied', async () => {
      const result = await paymentService.processPayment({
        orderId: 'ord-1',
        paymentMethod: 'Tunai',
        amountPaid: 120000,
        discountName: 'Promo Weekday 10%',
        discountAmount: 10000,
      });

      expect(result.transaction.discountName).toBe('Promo Weekday 10%');
      expect(result.transaction.discountAmount).toBe(10000);
      expect(result.transaction.subtotalAfterDiscount).toBe(90000);
    });

    // F-015: Shift totals updated via store
    it('should update shift store totals on cash payment', async () => {
      const updateShiftTotals = vi.fn();
      vi.mocked(useShiftStore.getState).mockReturnValue({
        activeShift: mockShift,
        setActiveShift: vi.fn(),
        updateShiftTotals,
      } as any);

      await paymentService.processPayment({
        orderId: 'ord-1',
        paymentMethod: 'Tunai',
        amountPaid: 120000,
      });

      expect(updateShiftTotals).toHaveBeenCalledWith(
        expect.objectContaining({
          cashSalesTotal: 111000,
          transactionCount: 1,
        })
      );
    });
  });

  describe('getSettings', () => {
    it('should return first settings row', async () => {
      vi.mocked(db.settings.toArray).mockResolvedValue([
        { id: 's1', ppnEnabled: true, ppnRate: 11 },
      ] as any);

      const result = await paymentService.getSettings();
      expect(result).toHaveProperty('ppnEnabled', true);
      expect(result).toHaveProperty('ppnRate', 11);
    });
  });
});
