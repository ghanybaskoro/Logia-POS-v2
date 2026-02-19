/**
 * Close Shift Page (S-015) -- Phase B real render tests
 * Source: F-015, S-015, UF-007
 * Route: /pos/shift/close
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

const { mockAddToast, mockCloseShift, mockPrintShiftReport } = vi.hoisted(() => ({
  mockAddToast: vi.fn(),
  mockCloseShift: vi.fn(),
  mockPrintShiftReport: vi.fn(),
}));

vi.mock('@/stores/uiStore', () => ({
  useUiStore: (selector: any) => selector({ addToast: mockAddToast }),
}));

const mockActiveShift = {
  id: 'shift-1',
  shiftNumber: 'SFT-001',
  cashierId: 'u1',
  openingBalance: 200000,
  cashSalesTotal: 500000,
  digitalSalesTotal: 300000,
  totalRevenue: 800000,
  transactionCount: 15,
  voidCount: 1,
  voidTotal: 25000,
  startTime: '2026-02-19T08:00:00Z',
  endTime: null,
  discrepancy: null,
};

vi.mock('@/hooks/useShift', () => ({
  useShift: () => ({ activeShift: mockActiveShift }),
}));

vi.mock('@/services/shiftService', () => ({
  shiftService: { closeShift: mockCloseShift },
}));

vi.mock('@/services/printService', () => ({
  printService: { printShiftReport: mockPrintShiftReport },
}));

vi.mock('@/utils/currency', () => ({
  formatRupiah: (n: number) => `Rp ${n.toLocaleString('id-ID')}`,
}));

vi.mock('@/utils/date', () => ({
  formatDateTime: () => '19/02/2026 08:00',
  getShiftDuration: () => '4j 30m',
}));

const mockTransactions = [
  {
    id: 'tx-1',
    transactionNumber: 'TRX-001',
    orderId: 'ord-1',
    shiftId: 'shift-1',
    grandTotal: 50000,
    paymentMethod: 'Tunai',
    createdAt: '2026-02-19T09:00:00Z',
  },
];

vi.mock('dexie-react-hooks', () => ({
  useLiveQuery: () => mockTransactions,
}));

vi.mock('@/db/database', () => ({
  db: {
    transactions: { where: vi.fn().mockReturnThis(), equals: vi.fn().mockReturnThis(), toArray: vi.fn() },
  },
}));

import CloseShiftPage from '@/pages/pos/CloseShiftPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <CloseShiftPage />
    </MemoryRouter>,
  );
}

describe('CloseShiftPage (S-015)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // S-015: Closing Lock Banner
  it('should display warning banner about one-way session', () => {
    renderPage();
    expect(screen.getByText(/Sesi penutupan kasir/)).toBeInTheDocument();
    expect(screen.getByText(/tidak bisa kembali/i)).toBeInTheDocument();
  });

  // S-015: Shift Summary
  describe('Shift Summary', () => {
    it('should display Ringkasan Shift heading', () => {
      renderPage();
      expect(screen.getByText('Ringkasan Shift')).toBeInTheDocument();
    });

    it('should display shift number', () => {
      renderPage();
      expect(screen.getByText('SFT-001')).toBeInTheDocument();
    });

    it('should display opening balance', () => {
      renderPage();
      expect(screen.getByText('Modal Awal')).toBeInTheDocument();
      expect(screen.getByText('Rp 200.000')).toBeInTheDocument();
    });

    it('should display total transaction count', () => {
      renderPage();
      expect(screen.getByText('Total Transaksi')).toBeInTheDocument();
      expect(screen.getByText('15')).toBeInTheDocument();
    });

    it('should display cash and digital sales', () => {
      renderPage();
      expect(screen.getByText('Penjualan Tunai')).toBeInTheDocument();
      expect(screen.getByText('Rp 500.000')).toBeInTheDocument();
      expect(screen.getByText('Penjualan Digital')).toBeInTheDocument();
      expect(screen.getByText('Rp 300.000')).toBeInTheDocument();
    });

    it('should display total revenue', () => {
      renderPage();
      expect(screen.getByText('Total Pendapatan')).toBeInTheDocument();
      expect(screen.getByText('Rp 800.000')).toBeInTheDocument();
    });

    it('should display void count and total', () => {
      renderPage();
      expect(screen.getByText('Void')).toBeInTheDocument();
      expect(screen.getByText('1x (Rp 25.000)')).toBeInTheDocument();
    });
  });

  // S-015: Transaction Report
  describe('Transaction Report', () => {
    it('should display Laporan Transaksi heading', () => {
      renderPage();
      expect(screen.getByText('Laporan Transaksi')).toBeInTheDocument();
    });

    it('should have print button', () => {
      renderPage();
      expect(screen.getByRole('button', { name: /cetak/i })).toBeInTheDocument();
    });
  });

  // S-015: Cash Reconciliation
  describe('Cash Reconciliation', () => {
    it('should display Rekonsiliasi Kas heading', () => {
      renderPage();
      expect(screen.getByText('Rekonsiliasi Kas')).toBeInTheDocument();
    });

    it('should display expected cash amount', () => {
      renderPage();
      expect(screen.getByText('Kas Diharapkan')).toBeInTheDocument();
      expect(screen.getByText('Rp 700.000')).toBeInTheDocument(); // 200k + 500k
    });

    it('should have numpad for entering actual cash', () => {
      renderPage();
      expect(screen.getByText('Kas Aktual (Hitung Fisik)')).toBeInTheDocument();
      // Numpad visible
      expect(screen.getByText('C')).toBeInTheDocument();
    });
  });

  // S-015: Close Shift Button
  describe('Close Shift Action', () => {
    it('should show Tutup Shift button', () => {
      renderPage();
      expect(screen.getByRole('button', { name: /tutup shift/i })).toBeInTheDocument();
    });

    it('should disable Tutup Shift when no cash entered', () => {
      renderPage();
      expect(screen.getByRole('button', { name: /tutup shift/i })).toBeDisabled();
    });
  });

  // S-015: Duration display
  it('should display shift duration', () => {
    renderPage();
    expect(screen.getByText('Durasi')).toBeInTheDocument();
    expect(screen.getByText('4j 30m')).toBeInTheDocument();
  });
});
