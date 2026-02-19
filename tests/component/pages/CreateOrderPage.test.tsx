/**
 * Create Order Page (S-003) -- Phase B real render tests
 * Source: F-001, F-018, S-003, UF-001
 * Route: /pos/orders/new, /pos/orders/:orderId/add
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
    useParams: () => ({}),
  };
});

const { mockAddToast, mockCreateOrder, mockAddItems } = vi.hoisted(() => ({
  mockAddToast: vi.fn(),
  mockCreateOrder: vi.fn(),
  mockAddItems: vi.fn(),
}));

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    user: { id: 'u1', displayName: 'Kasir Budi', role: 'waiter-cashier' },
  }),
}));

vi.mock('@/stores/uiStore', () => ({
  useUiStore: (selector: any) => selector({ addToast: mockAddToast }),
}));

vi.mock('@/services/orderService', () => ({
  orderService: {
    createOrder: mockCreateOrder,
    addItemsToOrder: mockAddItems,
  },
}));

vi.mock('@/utils/currency', () => ({
  formatRupiah: (n: number) => `Rp ${n.toLocaleString('id-ID')}`,
  calculateDiscountAmount: () => 0,
}));

vi.mock('@/config/constants', () => ({
  DEBOUNCE_SEARCH_MS: 0,
}));

const mockMenuItems = [
  { id: 'mi-1', name: 'Nasi Goreng', price: 25000, categoryId: 'cat-1', isAvailable: true, description: null, imageUrl: null, createdAt: '', updatedAt: '' },
  { id: 'mi-2', name: 'Mie Ayam', price: 20000, categoryId: 'cat-1', isAvailable: true, description: null, imageUrl: null, createdAt: '', updatedAt: '' },
  { id: 'mi-3', name: 'Es Teh', price: 5000, categoryId: 'cat-2', isAvailable: true, description: null, imageUrl: null, createdAt: '', updatedAt: '' },
];

const mockCategories = [
  { id: 'cat-1', name: 'Makanan', createdAt: '', updatedAt: '' },
  { id: 'cat-2', name: 'Minuman', createdAt: '', updatedAt: '' },
];

const mockTables = [
  { id: 'tbl-1', number: 1, name: 'Meja 1', capacity: 4, status: 'available', activeOrderId: null },
  { id: 'tbl-2', number: 2, name: 'Meja 2', capacity: 4, status: 'occupied', activeOrderId: 'ord-1' },
];

vi.mock('@/db/hooks', () => ({
  useAvailableMenuItems: () => mockMenuItems,
  useCategories: () => mockCategories,
  useTables: () => mockTables,
  useOrderItems: () => [],
  useDiscounts: () => [],
}));

import CreateOrderPage from '@/pages/pos/CreateOrderPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <CreateOrderPage />
    </MemoryRouter>,
  );
}

describe('CreateOrderPage (S-003)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // S-003: Page Title
  it('should display Pesanan Baru title for new order', () => {
    renderPage();
    expect(screen.getByText('Pesanan Baru')).toBeInTheDocument();
  });

  // S-003: Table Selector
  describe('Table Selector', () => {
    it('should display table selector for new order', () => {
      renderPage();
      expect(screen.getByText('Pilih meja...')).toBeInTheDocument();
    });

    it('should show Terisi indicator for occupied tables', () => {
      renderPage();
      expect(screen.getByText(/Meja 2 \(Terisi\)/)).toBeInTheDocument();
    });
  });

  // S-003: Menu Grid
  describe('Menu Grid', () => {
    it('should display all available menu items', () => {
      renderPage();
      expect(screen.getByText('Nasi Goreng')).toBeInTheDocument();
      expect(screen.getByText('Mie Ayam')).toBeInTheDocument();
      expect(screen.getByText('Es Teh')).toBeInTheDocument();
    });

    it('should display menu item prices', () => {
      renderPage();
      expect(screen.getByText('Rp 25.000')).toBeInTheDocument();
      expect(screen.getByText('Rp 20.000')).toBeInTheDocument();
      expect(screen.getByText('Rp 5.000')).toBeInTheDocument();
    });

    it('should add item to cart on click', () => {
      renderPage();
      fireEvent.click(screen.getByText('Nasi Goreng'));
      // Cart count appears in both desktop sidebar (Ringkasan) and mobile sheet
      expect(screen.getByText(/Ringkasan \(1 item\)/)).toBeInTheDocument();
    });
  });

  // S-003: Search & Category Filter
  describe('Search & Filter', () => {
    it('should render search bar with placeholder', () => {
      renderPage();
      expect(screen.getByPlaceholderText('Cari menu...')).toBeInTheDocument();
    });

    it('should render category filter select', () => {
      renderPage();
      expect(screen.getByText('Semua Kategori')).toBeInTheDocument();
    });
  });

  // S-003: Cart Summary
  describe('Cart Summary', () => {
    it('should show Kirim Pesanan button', () => {
      renderPage();
      const submitButtons = screen.getAllByRole('button', { name: /kirim pesanan/i });
      expect(submitButtons.length).toBeGreaterThanOrEqual(1);
    });

    it('should disable submit when cart is empty', () => {
      renderPage();
      const submitButtons = screen.getAllByRole('button', { name: /kirim pesanan/i });
      submitButtons.forEach((btn) => {
        expect(btn).toBeDisabled();
      });
    });
  });

  // S-003: Notes field
  it('should show notes textarea for new orders', () => {
    renderPage();
    expect(screen.getByPlaceholderText('Catatan khusus...')).toBeInTheDocument();
  });

  // S-003: Subtotal display
  it('should show Subtotal label in summary', () => {
    renderPage();
    expect(screen.getByText('Subtotal')).toBeInTheDocument();
  });
});
