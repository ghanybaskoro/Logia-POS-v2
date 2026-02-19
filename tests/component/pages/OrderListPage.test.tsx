/**
 * Order List Page (S-002) -- Phase B real render tests
 * Source: F-001, F-002, F-017, S-002, UF-001, UF-008, UF-009
 * Route: /pos/orders
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import React from 'react';
import { OrderStatus, VoidReason } from '@/types/enums';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate };
});

const { mockAddToast, mockUpdateStatus, mockCancelOrder } = vi.hoisted(() => ({
  mockAddToast: vi.fn(),
  mockUpdateStatus: vi.fn(),
  mockCancelOrder: vi.fn(),
}));

const mockActiveOrders = vi.fn();
const mockKitchenNotifications = vi.fn();
const mockRemoveKitchenReady = vi.fn();

vi.mock('@/db/hooks', () => ({
  useActiveOrders: () => mockActiveOrders(),
}));

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    user: { id: 'u1', displayName: 'Kasir Budi', role: 'waiter-cashier' },
  }),
}));

vi.mock('@/stores/uiStore', () => ({
  useUiStore: (selector: any) => selector({ addToast: mockAddToast }),
}));

vi.mock('@/stores/orderStore', () => ({
  useOrderStore: (selector?: any) => {
    const state = {
      kitchenReadyNotifications: mockKitchenNotifications(),
      removeKitchenReady: mockRemoveKitchenReady,
    };
    return selector ? selector(state) : state;
  },
}));

vi.mock('@/services/orderService', () => ({
  orderService: {
    updateStatus: mockUpdateStatus,
    cancelOrder: mockCancelOrder,
  },
}));

vi.mock('@/utils/currency', () => ({
  formatRupiah: (n: number) => `Rp ${n.toLocaleString('id-ID')}`,
}));

import OrderListPage from '@/pages/pos/OrderListPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <OrderListPage />
    </MemoryRouter>,
  );
}

const sampleOrders = [
  {
    id: 'ord-1',
    orderNumber: 'ORD-001',
    tableId: 'tbl-1',
    createdBy: 'u1',
    subtotal: 50000,
    status: OrderStatus.Pending,
    specialNotes: null,
    discountId: null,
    discountAmount: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'ord-2',
    orderNumber: 'ORD-002',
    tableId: 'tbl-2',
    createdBy: 'u1',
    subtotal: 80000,
    status: OrderStatus.Cooking,
    specialNotes: null,
    discountId: null,
    discountAmount: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'ord-3',
    orderNumber: 'ORD-003',
    tableId: 'tbl-3',
    createdBy: 'u1',
    subtotal: 120000,
    status: OrderStatus.Ready,
    specialNotes: null,
    discountId: null,
    discountAmount: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'ord-4',
    orderNumber: 'ORD-004',
    tableId: 'tbl-4',
    createdBy: 'u1',
    subtotal: 60000,
    status: OrderStatus.Served,
    specialNotes: null,
    discountId: null,
    discountAmount: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

describe('OrderListPage (S-002)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockActiveOrders.mockReturnValue(sampleOrders);
    mockKitchenNotifications.mockReturnValue([]);
  });

  // S-002: Kitchen Ready Notification Bar
  describe('Kitchen Ready Notification Bar', () => {
    it('should show notification bar when kitchenReadyNotifications is not empty', () => {
      mockKitchenNotifications.mockReturnValue([
        {
          orderId: 'ord-3',
          orderNumber: 'ORD-003',
          tableNumber: 3,
          items: [{ name: 'Nasi Goreng', quantity: 2 }],
          timestamp: new Date().toISOString(),
        },
      ]);
      renderPage();
      expect(screen.getByText(/Meja 3 - Pesanan Siap!/)).toBeInTheDocument();
    });

    it('should display items in notification', () => {
      mockKitchenNotifications.mockReturnValue([
        {
          orderId: 'ord-3',
          orderNumber: 'ORD-003',
          tableNumber: 3,
          items: [{ name: 'Nasi Goreng', quantity: 2 }],
          timestamp: new Date().toISOString(),
        },
      ]);
      renderPage();
      expect(screen.getByText(/Nasi Goreng x2/)).toBeInTheDocument();
    });

    it('should have Sudah Diantar button on each notification', () => {
      mockKitchenNotifications.mockReturnValue([
        {
          orderId: 'ord-3',
          orderNumber: 'ORD-003',
          tableNumber: 3,
          items: [{ name: 'Nasi Goreng', quantity: 2 }],
          timestamp: new Date().toISOString(),
        },
      ]);
      renderPage();
      expect(screen.getByRole('button', { name: /sudah diantar/i })).toBeInTheDocument();
    });

    it('should hide notification bar when no pending notifications', () => {
      mockKitchenNotifications.mockReturnValue([]);
      renderPage();
      expect(screen.queryByText(/Pesanan Siap!/)).not.toBeInTheDocument();
    });
  });

  // S-002: Active Orders List
  describe('Active Orders List', () => {
    it('should display order cards with order numbers and totals', () => {
      renderPage();
      expect(screen.getByText('ORD-001')).toBeInTheDocument();
      expect(screen.getByText('ORD-002')).toBeInTheDocument();
      expect(screen.getByText('ORD-003')).toBeInTheDocument();
    });

    it('should show status badges (Menunggu, Dimasak, Siap, Disajikan)', () => {
      renderPage();
      // Each status text appears both as filter tab and as badge on the card
      expect(screen.getAllByText('Menunggu').length).toBeGreaterThanOrEqual(2);
      expect(screen.getAllByText('Dimasak').length).toBeGreaterThanOrEqual(2);
      expect(screen.getAllByText('Siap').length).toBeGreaterThanOrEqual(2);
      expect(screen.getAllByText('Disajikan').length).toBeGreaterThanOrEqual(2);
    });

    it('should show Tambah Item button on pending/cooking orders', () => {
      renderPage();
      const tambahButtons = screen.getAllByRole('button', { name: /tambah item/i });
      expect(tambahButtons.length).toBe(2); // pending + cooking
    });

    it('should show Bayar button on served/ready orders', () => {
      renderPage();
      const bayarButtons = screen.getAllByRole('button', { name: /bayar/i });
      expect(bayarButtons.length).toBe(2); // ready + served
    });

    it('should show Batalkan button on pending/cooking orders', () => {
      renderPage();
      const batalButtons = screen.getAllByRole('button', { name: /batalkan/i });
      expect(batalButtons.length).toBe(2); // pending + cooking
    });
  });

  // S-002: Filter Tabs
  describe('Filter Tabs', () => {
    it('should render filter tabs: Semua, Menunggu, Dimasak, Siap, Disajikan', () => {
      renderPage();
      expect(screen.getByText('Semua')).toBeInTheDocument();
      // The tab labels
      expect(screen.getAllByText('Menunggu').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('Dimasak').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('Siap').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('Disajikan').length).toBeGreaterThanOrEqual(1);
    });

    it('should filter orders when tab is selected', () => {
      renderPage();
      // Click on Menunggu tab
      const tabs = screen.getAllByText('Menunggu');
      // First is the tab, click it
      fireEvent.click(tabs[0]);
      // Only ORD-001 should be visible (pending)
      expect(screen.getByText('ORD-001')).toBeInTheDocument();
      expect(screen.queryByText('ORD-002')).not.toBeInTheDocument();
    });
  });

  // S-002: Empty state
  it('should show empty state when no active orders', () => {
    mockActiveOrders.mockReturnValue([]);
    renderPage();
    expect(screen.getByText('Belum ada pesanan aktif')).toBeInTheDocument();
  });

  // S-002: New Order FAB
  it('should navigate to new order when FAB is tapped', () => {
    renderPage();
    // The FAB is a button with Plus icon
    const buttons = screen.getAllByRole('button');
    const fabButton = buttons.find((b) => b.classList.contains('fixed'));
    expect(fabButton).toBeDefined();
    if (fabButton) {
      fireEvent.click(fabButton);
      expect(mockNavigate).toHaveBeenCalledWith('/pos/orders/new');
    }
  });

  // S-002: Cancel Order
  describe('Cancel Order', () => {
    it('should show cancel modal with reason select on Batalkan tap', () => {
      renderPage();
      const batalButtons = screen.getAllByRole('button', { name: /^batalkan$/i });
      fireEvent.click(batalButtons[0]);
      expect(screen.getByText('Pilih alasan pembatalan pesanan:')).toBeInTheDocument();
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('should disable confirm button when no reason selected', () => {
      renderPage();
      const batalButtons = screen.getAllByRole('button', { name: /^batalkan$/i });
      fireEvent.click(batalButtons[0]);
      // The "Batalkan Pesanan" button in the modal should be disabled when no reason is selected
      const modalDialog = screen.getByRole('dialog');
      const confirmButton = modalDialog.querySelector('button[disabled]');
      expect(confirmButton).toBeTruthy();
      expect(confirmButton?.textContent).toMatch(/Batalkan Pesanan/);
    });
  });

  // Navigation tests
  it('should navigate to payment when Bayar is tapped on ready order', () => {
    renderPage();
    const bayarButtons = screen.getAllByRole('button', { name: /bayar/i });
    fireEvent.click(bayarButtons[0]); // First Bayar button = ready order (ord-3)
    expect(mockNavigate).toHaveBeenCalledWith('/pos/orders/ord-3/pay');
  });
});
