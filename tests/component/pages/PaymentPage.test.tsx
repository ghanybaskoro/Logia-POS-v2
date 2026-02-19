/**
 * Payment Page (S-004) -- Phase B real render tests
 * Source: F-003, F-016, F-018, S-004, UF-002
 * Route: /pos/orders/:orderId/pay
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import React from 'react';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useParams: () => ({ orderId: 'ord-1' }),
  };
});

const { mockAddToast, mockProcessPayment, mockPrintReceipt } = vi.hoisted(() => ({
  mockAddToast: vi.fn(),
  mockProcessPayment: vi.fn(),
  mockPrintReceipt: vi.fn(),
}));

vi.mock('@/stores/uiStore', () => ({
  useUiStore: (selector: any) => selector({ addToast: mockAddToast }),
}));

vi.mock('@/services/paymentService', () => ({
  paymentService: {
    calculateBreakdown: (subtotal: number, discount: number, ppnEnabled: boolean, ppnRate: number) => {
      const afterDiscount = subtotal - discount;
      const ppnAmount = ppnEnabled ? Math.round(afterDiscount * ppnRate / 100) : 0;
      return { subtotal, discountAmount: discount, afterDiscount, ppnAmount, grandTotal: afterDiscount + ppnAmount };
    },
    processPayment: mockProcessPayment,
  },
}));

vi.mock('@/services/printService', () => ({
  printService: { printReceipt: mockPrintReceipt },
}));

vi.mock('@/utils/currency', () => ({
  formatRupiah: (n: number) => `Rp ${n.toLocaleString('id-ID')}`,
  calculateDiscountAmount: () => 0,
}));

vi.mock('@/utils/date', () => ({
  formatDateTime: () => '19/02/2026 10:00',
}));

const mockOrder = {
  id: 'ord-1',
  orderNumber: 'ORD-001',
  tableId: 'tbl-1',
  subtotal: 100000,
  status: 'served',
  discountId: null,
  discountAmount: 0,
  createdAt: '2026-02-19T10:00:00Z',
  updatedAt: '2026-02-19T10:00:00Z',
};

const mockOrderItems = [
  { id: 'oi-1', orderId: 'ord-1', menuItemId: 'mi-1', menuItemName: 'Nasi Goreng', quantity: 2, unitPrice: 25000, lineTotal: 50000, isAdditional: false },
  { id: 'oi-2', orderId: 'ord-1', menuItemId: 'mi-2', menuItemName: 'Es Teh', quantity: 2, unitPrice: 5000, lineTotal: 10000, isAdditional: false },
];

const mockSettings = {
  id: 's-1',
  ppnEnabled: true,
  ppnRate: 11,
  restaurantName: 'Test Resto',
  receiptFooter: 'Terima kasih',
  showPpnOnReceipt: true,
};

vi.mock('dexie-react-hooks', () => ({
  useLiveQuery: (fn: any) => {
    const fnStr = fn.toString();
    if (fnStr.includes('orders') && fnStr.includes('get')) return mockOrder;
    if (fnStr.includes('orderItems') || fnStr.includes('orderId')) return mockOrderItems;
    if (fnStr.includes('settings')) return mockSettings;
    if (fnStr.includes('discounts')) return [];
    if (fnStr.includes('paymentMethodConfigs')) return [];
    return undefined;
  },
}));

vi.mock('@/db/database', () => ({
  db: {
    orders: { get: vi.fn() },
    orderItems: { where: vi.fn().mockReturnThis(), equals: vi.fn().mockReturnThis(), toArray: vi.fn() },
    settings: { toArray: vi.fn() },
    discounts: { where: vi.fn().mockReturnThis(), equals: vi.fn().mockReturnThis(), toArray: vi.fn() },
    paymentMethodConfigs: { where: vi.fn().mockReturnThis(), equals: vi.fn().mockReturnThis(), toArray: vi.fn() },
  },
}));

import PaymentPage from '@/pages/pos/PaymentPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <PaymentPage />
    </MemoryRouter>,
  );
}

describe('PaymentPage (S-004)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // S-004: Order Detail
  describe('Order Detail', () => {
    it('should display Detail Pesanan heading', () => {
      renderPage();
      expect(screen.getByText('Detail Pesanan')).toBeInTheDocument();
    });

    it('should display order items with names and quantities', () => {
      renderPage();
      expect(screen.getByText(/Nasi Goreng x2/)).toBeInTheDocument();
      expect(screen.getByText(/Es Teh x2/)).toBeInTheDocument();
    });

    it('should display subtotal', () => {
      renderPage();
      expect(screen.getByText('Subtotal')).toBeInTheDocument();
    });

    it('should display PPN amount when enabled', () => {
      renderPage();
      expect(screen.getByText(/PPN \(11%\)/)).toBeInTheDocument();
    });

    it('should display Grand Total', () => {
      renderPage();
      expect(screen.getByText('Grand Total')).toBeInTheDocument();
    });
  });

  // S-004: Payment Method Tabs
  describe('Payment Method Tabs', () => {
    it('should display all four payment tabs', () => {
      renderPage();
      expect(screen.getByText('Tunai')).toBeInTheDocument();
      expect(screen.getByText('QRIS')).toBeInTheDocument();
      expect(screen.getByText('E-Wallet')).toBeInTheDocument();
      expect(screen.getByText('Transfer')).toBeInTheDocument();
    });

    it('should default to Tunai tab', () => {
      renderPage();
      expect(screen.getByText('Jumlah Dibayar')).toBeInTheDocument();
    });
  });

  // S-004: Cash Payment
  describe('Cash Payment', () => {
    it('should show quick amount buttons', () => {
      renderPage();
      // Quick amounts overlap with order subtotals/totals, so use getAllByText
      expect(screen.getAllByText('Rp 50.000').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('Rp 100.000').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('Rp 200.000').length).toBeGreaterThanOrEqual(1);
    });

    it('should show Uang Pas button', () => {
      renderPage();
      expect(screen.getByText('Uang Pas')).toBeInTheDocument();
    });

    it('should show numpad digits', () => {
      renderPage();
      expect(screen.getByText('1')).toBeInTheDocument();
      expect(screen.getByText('5')).toBeInTheDocument();
      expect(screen.getByText('C')).toBeInTheDocument();
    });

    it('should show change amount when overpaid', () => {
      renderPage();
      fireEvent.click(screen.getByText('Rp 200.000'));
      expect(screen.getByText(/Kembalian:/)).toBeInTheDocument();
    });
  });

  // S-004: QRIS Payment
  describe('QRIS Payment', () => {
    it('should show QR code placeholder when QRIS tab selected', () => {
      renderPage();
      fireEvent.click(screen.getByText('QRIS'));
      expect(screen.getByText('Minta customer scan QR code ini')).toBeInTheDocument();
      expect(screen.getByText('QR Code QRIS')).toBeInTheDocument();
    });

    it('should show Pembayaran Diterima button for QRIS', () => {
      renderPage();
      fireEvent.click(screen.getByText('QRIS'));
      expect(screen.getByRole('button', { name: /pembayaran diterima/i })).toBeInTheDocument();
    });
  });

  // S-004: Transfer Payment
  describe('Transfer Payment', () => {
    it('should show bank info when Transfer tab selected', () => {
      renderPage();
      fireEvent.click(screen.getByText('Transfer'));
      expect(screen.getByText('Transfer Diterima')).toBeInTheDocument();
    });
  });

  // S-004: Pay Button
  it('should show Bayar button with grand total', () => {
    renderPage();
    const payButton = screen.getByRole('button', { name: /^bayar rp/i });
    expect(payButton).toBeInTheDocument();
    expect(payButton).toBeDisabled();
  });
});
