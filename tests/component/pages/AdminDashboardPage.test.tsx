/**
 * Admin Dashboard Page (S-008) -- Phase B real render tests
 * Source: F-007, F-012, S-008
 * Route: /admin/dashboard
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import React from 'react';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate };
});

const mockTransactions = [
  { id: 'tx-1', transactionNumber: 'TRX-001', grandTotal: 100000, paymentMethod: 'Tunai', discountAmount: 5000, isVoided: false, createdAt: '2026-02-19T10:00:00Z', cashierId: 'u1' },
  { id: 'tx-2', transactionNumber: 'TRX-002', grandTotal: 80000, paymentMethod: 'QRIS', discountAmount: 0, isVoided: false, createdAt: '2026-02-19T12:00:00Z', cashierId: 'u1' },
];

const mockShifts = [
  { id: 'sh-1', shiftNumber: 'SFT-001', startTime: '2026-02-19T08:00:00Z', transactionCount: 10, totalRevenue: 500000, discrepancy: 0 },
];

const mockVoids = [
  { id: 'v-1', voidAmount: 25000, createdAt: '2026-02-19T11:00:00Z' },
];

const mockLowStockItems = [
  { id: 'inv-1', name: 'Beras', quantity: 5, unit: 'kg', minimumThreshold: 10 },
];

vi.mock('dexie-react-hooks', () => ({
  useLiveQuery: (fn: any) => {
    const fnStr = fn.toString();
    if (fnStr.includes('transactions')) return mockTransactions;
    if (fnStr.includes('shifts')) return mockShifts;
    if (fnStr.includes('voidRecords')) return mockVoids;
    return undefined;
  },
}));

vi.mock('@/db/database', () => ({
  db: {
    transactions: { where: vi.fn().mockReturnThis(), above: vi.fn().mockReturnThis(), toArray: vi.fn() },
    shifts: { where: vi.fn().mockReturnThis(), above: vi.fn().mockReturnThis(), toArray: vi.fn() },
    voidRecords: { where: vi.fn().mockReturnThis(), above: vi.fn().mockReturnThis(), toArray: vi.fn() },
  },
}));

vi.mock('@/db/hooks', () => ({
  useLowStockItems: () => mockLowStockItems,
}));

vi.mock('@/utils/currency', () => ({
  formatRupiah: (n: number) => `Rp ${n.toLocaleString('id-ID')}`,
}));

import AdminDashboardPage from '@/pages/admin/AdminDashboardPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <AdminDashboardPage />
    </MemoryRouter>,
  );
}

describe('AdminDashboardPage (S-008)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // S-008: Header
  it('should display Dashboard Bisnis header', () => {
    renderPage();
    expect(screen.getByText('Dashboard Bisnis')).toBeInTheDocument();
  });

  // S-008: Date Range Selector
  describe('Date Range Selector', () => {
    it('should render date range presets', () => {
      renderPage();
      expect(screen.getByText('Hari Ini')).toBeInTheDocument();
      expect(screen.getByText('Minggu Ini')).toBeInTheDocument();
      expect(screen.getByText('Bulan Ini')).toBeInTheDocument();
    });
  });

  // S-008: KPI Cards
  describe('KPI Cards', () => {
    it('should display Total Pendapatan', () => {
      renderPage();
      expect(screen.getByText('Total Pendapatan')).toBeInTheDocument();
    });

    it('should display Jumlah Transaksi', () => {
      renderPage();
      expect(screen.getByText('Jumlah Transaksi')).toBeInTheDocument();
    });

    it('should display Rata-rata / Transaksi', () => {
      renderPage();
      expect(screen.getByText('Rata-rata / Transaksi')).toBeInTheDocument();
    });

    it('should display Tunai card', () => {
      renderPage();
      expect(screen.getAllByText('Tunai').length).toBeGreaterThanOrEqual(1);
    });

    it('should display Total Void', () => {
      renderPage();
      expect(screen.getByText('Total Void')).toBeInTheDocument();
    });

    it('should display Total Diskon', () => {
      renderPage();
      expect(screen.getByText('Total Diskon')).toBeInTheDocument();
    });
  });

  // S-008: Payment Breakdown
  it('should display Metode Pembayaran section', () => {
    renderPage();
    expect(screen.getByText('Metode Pembayaran')).toBeInTheDocument();
  });

  // S-008: Peak Hours
  it('should display Jam Sibuk section', () => {
    renderPage();
    expect(screen.getByText('Jam Sibuk')).toBeInTheDocument();
  });

  // S-008: Shift Performance
  it('should display Performa Shift section', () => {
    renderPage();
    expect(screen.getByText('Performa Shift')).toBeInTheDocument();
  });

  // S-008: Low Stock
  describe('Low Stock Widget', () => {
    it('should display Stok Rendah section with items', () => {
      renderPage();
      expect(screen.getByText('Stok Rendah')).toBeInTheDocument();
      expect(screen.getByText('Beras')).toBeInTheDocument();
    });

    it('should have Kelola Stok link', () => {
      renderPage();
      expect(screen.getByText('Kelola Stok')).toBeInTheDocument();
    });
  });
});
