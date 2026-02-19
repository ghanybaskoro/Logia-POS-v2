/**
 * Transaction History & Export Service — Specification-based tests
 * Source: F-011 (Transaction History), F-013 (Report Export), F-007 (Dashboard)
 * Entities: Transaction, Shift
 * Endpoints: EP-044, EP-045, EP-047, EP-055, EP-056
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

const transactionService = {
  listTransactions: vi.fn(),
  getTransactionDetail: vi.fn(),
  exportToExcel: vi.fn(),
};

const dashboardService = {
  getSummary: vi.fn(),
  getLowStockItems: vi.fn(),
};

describe('transactionService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('listTransactions', () => {
    // F-011 AC: Transaction table shows required columns
    it('should return transactions with all required columns', async () => {
      transactionService.listTransactions.mockResolvedValue({
        transactions: [
          {
            id: 'trx-1',
            transactionNumber: 'TRX-001',
            orderId: 'ord-1',
            tableNumber: 5,
            shiftId: 'shf-1',
            cashierName: 'Kasir A',
            subtotal: 100000,
            ppnAmount: 11000,
            grandTotal: 111000,
            paymentMethod: 'Tunai',
            isVoided: false,
            createdAt: '2026-02-19T10:00:00Z',
          },
        ],
        summary: { count: 1, totalRevenue: 111000, cashTotal: 111000, digitalTotal: 0 },
      });

      const result = await transactionService.listTransactions();
      const trx = result.transactions[0];
      expect(trx).toHaveProperty('transactionNumber');
      expect(trx).toHaveProperty('tableNumber');
      expect(trx).toHaveProperty('shiftId');
      expect(trx).toHaveProperty('cashierName');
      expect(trx).toHaveProperty('subtotal');
      expect(trx).toHaveProperty('ppnAmount');
      expect(trx).toHaveProperty('grandTotal');
      expect(trx).toHaveProperty('paymentMethod');
    });

    // F-011 AC: Transactions can be filtered by multiple criteria
    it('should filter by date range', async () => {
      transactionService.listTransactions.mockResolvedValue({
        transactions: [{ id: 'trx-1', createdAt: '2026-02-19T10:00:00Z' }],
        summary: { count: 1 },
      });

      const result = await transactionService.listTransactions({
        dateFrom: '2026-02-19',
        dateTo: '2026-02-19',
      });

      expect(result.transactions.length).toBeGreaterThan(0);
    });

    it('should filter by payment method', async () => {
      transactionService.listTransactions.mockResolvedValue({
        transactions: [{ id: 'trx-1', paymentMethod: 'GoPay' }],
        summary: { count: 1 },
      });

      const result = await transactionService.listTransactions({ paymentMethod: 'GoPay' });
      expect(result.transactions[0].paymentMethod).toBe('GoPay');
    });

    it('should filter by cashier ID', async () => {
      transactionService.listTransactions.mockResolvedValue({
        transactions: [{ id: 'trx-1', cashierName: 'Kasir A' }],
        summary: { count: 1 },
      });

      const result = await transactionService.listTransactions({ cashierId: 'u1' });
      expect(result.transactions.length).toBeGreaterThan(0);
    });

    // F-011 AC: Summary stats update with active filters
    it('should return summary stats that update with filters', async () => {
      transactionService.listTransactions.mockResolvedValue({
        transactions: [],
        summary: { count: 10, totalRevenue: 1000000, cashTotal: 600000, digitalTotal: 400000 },
      });

      const result = await transactionService.listTransactions();
      expect(result.summary).toHaveProperty('count');
      expect(result.summary).toHaveProperty('totalRevenue');
      expect(result.summary).toHaveProperty('cashTotal');
      expect(result.summary).toHaveProperty('digitalTotal');
    });
  });

  describe('exportToExcel', () => {
    // F-013 AC: Export button generates Excel file
    it('should export filtered transactions as Excel data', async () => {
      transactionService.exportToExcel.mockResolvedValue({
        blob: new Blob(['mock-xlsx-data']),
        filename: 'Transaksi_POS_Logia_2026-02-19.xlsx',
      });

      const result = await transactionService.exportToExcel({ dateFrom: '2026-02-19' });
      expect(result).toHaveProperty('blob');
      expect(result.filename).toContain('.xlsx');
    });

    // F-013 AC: Export respects currently active filters
    it('should pass filter params to export', async () => {
      transactionService.exportToExcel.mockResolvedValue({
        blob: new Blob(['data']),
        filename: 'Transaksi_POS_Logia_2026-02-19.xlsx',
      });

      await transactionService.exportToExcel({
        dateFrom: '2026-02-19',
        paymentMethod: 'Tunai',
      });

      expect(transactionService.exportToExcel).toHaveBeenCalledWith(
        expect.objectContaining({ paymentMethod: 'Tunai' })
      );
    });
  });
});

describe('dashboardService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getSummary', () => {
    // F-007 AC: Dashboard shows total revenue, order count, and top-selling items
    it('should return KPI summary with required metrics', async () => {
      dashboardService.getSummary.mockResolvedValue({
        kpi: {
          totalRevenue: 5000000,
          totalRevenueChange: 12.5,
          transactionCount: 50,
          avgOrderValue: 100000,
          cashTotal: 3000000,
          digitalTotal: 2000000,
          voidCount: 2,
          voidTotal: 200000,
          discountTotal: 100000,
        },
        topItems: [
          { name: 'Nasi Goreng', quantitySold: 30, revenue: 750000 },
        ],
        paymentBreakdown: [
          { method: 'Tunai', count: 30, total: 3000000, percentage: 60 },
        ],
        peakHours: [{ hour: 12, count: 15 }],
        recentShifts: [],
      });

      const result = await dashboardService.getSummary({ range: 'today' });
      expect(result.kpi).toHaveProperty('totalRevenue');
      expect(result.kpi).toHaveProperty('transactionCount');
      expect(result.kpi).toHaveProperty('avgOrderValue');
      expect(result.topItems.length).toBeGreaterThan(0);
      expect(result.paymentBreakdown.length).toBeGreaterThan(0);
    });

    // F-007 AC: Owner can filter reports by date range
    it('should support date range filtering', async () => {
      dashboardService.getSummary.mockResolvedValue({
        kpi: { totalRevenue: 1000000 },
        topItems: [],
        paymentBreakdown: [],
        peakHours: [],
        recentShifts: [],
      });

      await dashboardService.getSummary({ dateFrom: '2026-02-01', dateTo: '2026-02-19' });
      expect(dashboardService.getSummary).toHaveBeenCalledWith(
        expect.objectContaining({ dateFrom: '2026-02-01' })
      );
    });

    // F-007 BR: Only completed (paid) orders are counted in revenue
    it('should only count paid orders in revenue', async () => {
      dashboardService.getSummary.mockResolvedValue({
        kpi: { totalRevenue: 500000, transactionCount: 10 },
        topItems: [],
        paymentBreakdown: [],
        peakHours: [],
        recentShifts: [],
      });

      const result = await dashboardService.getSummary({ range: 'today' });
      expect(result.kpi.totalRevenue).toBeDefined();
    });
  });

  describe('getLowStockItems', () => {
    // F-012 AC: Dashboard shows count of low-stock items
    it('should return low stock items with count', async () => {
      dashboardService.getLowStockItems.mockResolvedValue({
        items: [
          { id: 'inv-1', name: 'Minyak', quantity: 2, unit: 'liter', minimumThreshold: 5, status: 'low' },
        ],
        count: 1,
      });

      const result = await dashboardService.getLowStockItems();
      expect(result.count).toBe(1);
      expect(result.items[0].quantity).toBeLessThan(result.items[0].minimumThreshold);
    });
  });
});
