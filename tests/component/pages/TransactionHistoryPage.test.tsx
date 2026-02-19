/**
 * Transaction History Page (S-012) -- Phase B real render tests
 * Source: F-011, F-013, S-012
 * Route: /admin/transactions
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import React from 'react';

const { mockAddToast, mockExportToExcel } = vi.hoisted(() => ({
  mockAddToast: vi.fn(),
  mockExportToExcel: vi.fn(),
}));

vi.mock('@/stores/uiStore', () => ({
  useUiStore: (selector: any) => selector({ addToast: mockAddToast }),
}));

vi.mock('@/services/exportService', () => ({
  exportService: { exportTransactionsToExcel: mockExportToExcel },
}));

vi.mock('@/services/printService', () => ({
  printService: { printReceipt: vi.fn() },
}));

vi.mock('@/utils/currency', () => ({
  formatRupiah: (n: number) => `Rp ${n.toLocaleString('id-ID')}`,
}));

vi.mock('@/utils/date', () => ({
  formatDateTime: () => '19/02/2026 10:00',
}));

const mockTransactions = [
  {
    id: 'tx-1',
    transactionNumber: 'TRX-001',
    orderId: 'ord-1',
    shiftId: 'sh-1',
    cashierId: 'u1',
    tableNumber: 1,
    subtotal: 100000,
    discountAmount: 0,
    discountName: null,
    ppnRate: 11,
    ppnAmount: 11000,
    grandTotal: 111000,
    amountPaid: 150000,
    changeAmount: 39000,
    paymentMethod: 'Tunai',
    digitalPaymentRef: null,
    isVoided: false,
    createdAt: '2026-02-19T10:00:00Z',
    updatedAt: '2026-02-19T10:00:00Z',
  },
  {
    id: 'tx-2',
    transactionNumber: 'TRX-002',
    orderId: 'ord-2',
    shiftId: 'sh-1',
    cashierId: 'u1',
    tableNumber: 2,
    subtotal: 80000,
    discountAmount: 0,
    discountName: null,
    ppnRate: 11,
    ppnAmount: 8800,
    grandTotal: 88800,
    amountPaid: 88800,
    changeAmount: 0,
    paymentMethod: 'QRIS',
    digitalPaymentRef: 'REF-123',
    isVoided: false,
    createdAt: '2026-02-19T12:00:00Z',
    updatedAt: '2026-02-19T12:00:00Z',
  },
];

const mockShifts = [
  { id: 'sh-1', shiftNumber: 'SFT-001' },
];

const mockUsers = [
  { id: 'u1', displayName: 'Kasir Budi', username: 'budi', role: 'waiter-cashier' },
];

vi.mock('dexie-react-hooks', () => ({
  useLiveQuery: (fn: any) => {
    const fnStr = fn.toString();
    if (fnStr.includes('transactions')) return mockTransactions;
    if (fnStr.includes('shifts')) return mockShifts;
    if (fnStr.includes('users')) return mockUsers;
    if (fnStr.includes('orderItems') || fnStr.includes('orderId')) return [];
    return undefined;
  },
}));

vi.mock('@/db/database', () => ({
  db: {
    transactions: { reverse: vi.fn().mockReturnThis(), sortBy: vi.fn() },
    shifts: { toArray: vi.fn() },
    users: { toArray: vi.fn() },
    orderItems: { where: vi.fn().mockReturnThis(), equals: vi.fn().mockReturnThis(), toArray: vi.fn() },
  },
}));

import TransactionHistoryPage from '@/pages/admin/TransactionHistoryPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <TransactionHistoryPage />
    </MemoryRouter>,
  );
}

describe('TransactionHistoryPage (S-012)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // S-012: Filter Bar
  describe('Filter Bar', () => {
    it('should have transaction ID search input', () => {
      renderPage();
      expect(screen.getByPlaceholderText('TRX-...')).toBeInTheDocument();
    });

    it('should have date range inputs', () => {
      renderPage();
      expect(screen.getByText('Dari Tanggal')).toBeInTheDocument();
      expect(screen.getByText('Sampai Tanggal')).toBeInTheDocument();
    });

    it('should have payment method filter', () => {
      renderPage();
      expect(screen.getByText('Metode Bayar')).toBeInTheDocument();
    });

    it('should have PIC Kasir filter', () => {
      renderPage();
      expect(screen.getByText('PIC Kasir')).toBeInTheDocument();
    });

    it('should have Shift filter', () => {
      renderPage();
      expect(screen.getByText('Shift')).toBeInTheDocument();
    });

    it('should have Reset Filter button', () => {
      renderPage();
      expect(screen.getByRole('button', { name: /reset filter/i })).toBeInTheDocument();
    });

    it('should have Export Excel button', () => {
      renderPage();
      expect(screen.getByRole('button', { name: /export excel/i })).toBeInTheDocument();
    });
  });

  // S-012: Summary Stats
  it('should display summary stat badges', () => {
    renderPage();
    expect(screen.getByText(/2 Transaksi/)).toBeInTheDocument();
  });

  // S-012: Transaction Table
  describe('Transaction Table', () => {
    it('should display transaction numbers', () => {
      renderPage();
      expect(screen.getByText('TRX-001')).toBeInTheDocument();
      expect(screen.getByText('TRX-002')).toBeInTheDocument();
    });

    it('should display payment methods', () => {
      renderPage();
      expect(screen.getAllByText('Tunai').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('QRIS').length).toBeGreaterThanOrEqual(1);
    });

    it('should display table column headers', () => {
      renderPage();
      expect(screen.getByText('Tanggal/Waktu')).toBeInTheDocument();
      expect(screen.getByText('ID')).toBeInTheDocument();
      expect(screen.getByText('Meja')).toBeInTheDocument();
      expect(screen.getByText('Total')).toBeInTheDocument();
      expect(screen.getByText('Metode')).toBeInTheDocument();
    });
  });
});
