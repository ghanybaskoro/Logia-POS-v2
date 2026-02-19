/**
 * Inventory Page (S-011) -- Phase B real render tests
 * Source: F-004, F-012, S-011, UF-003
 * Route: /admin/inventory
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import React from 'react';

const { mockAddToast, mockCreateItem, mockRestock, mockGetMovements, mockUpdateItem, mockDeleteItem } = vi.hoisted(() => ({
  mockAddToast: vi.fn(),
  mockCreateItem: vi.fn(),
  mockRestock: vi.fn(),
  mockGetMovements: vi.fn().mockResolvedValue([]),
  mockUpdateItem: vi.fn(),
  mockDeleteItem: vi.fn(),
}));

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    user: { id: 'u1', displayName: 'Owner', role: 'owner' },
  }),
}));

vi.mock('@/stores/uiStore', () => ({
  useUiStore: (selector: any) => selector({ addToast: mockAddToast }),
}));

vi.mock('@/services/inventoryService', () => ({
  inventoryService: {
    createItem: mockCreateItem,
    restock: mockRestock,
    getMovements: mockGetMovements,
    updateItem: mockUpdateItem,
    deleteItem: mockDeleteItem,
  },
}));

const mockInventoryItems = [
  { id: 'inv-1', name: 'Beras', quantity: 50, unit: 'kg', minimumThreshold: 10, createdAt: '', updatedAt: '' },
  { id: 'inv-2', name: 'Minyak', quantity: 3, unit: 'liter', minimumThreshold: 5, createdAt: '', updatedAt: '' },
  { id: 'inv-3', name: 'Garam', quantity: 0, unit: 'kg', minimumThreshold: 2, createdAt: '', updatedAt: '' },
];

vi.mock('dexie-react-hooks', () => ({
  useLiveQuery: () => mockInventoryItems,
}));

vi.mock('@/db/database', () => ({
  db: {
    inventoryItems: { toArray: vi.fn() },
  },
}));

vi.mock('@/utils/date', () => ({
  formatDate: () => '19/02/2026',
}));

import InventoryPage from '@/pages/admin/InventoryPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <InventoryPage />
    </MemoryRouter>,
  );
}

describe('InventoryPage (S-011)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // S-011: Toolbar
  describe('Toolbar', () => {
    it('should have Tambah Item button', () => {
      renderPage();
      expect(screen.getByRole('button', { name: /tambah item/i })).toBeInTheDocument();
    });

    it('should have search bar', () => {
      renderPage();
      expect(screen.getByPlaceholderText('Cari item...')).toBeInTheDocument();
    });

    it('should have Stok Rendah filter toggle', () => {
      renderPage();
      expect(screen.getByText('Stok Rendah')).toBeInTheDocument();
    });
  });

  // S-011: Stock Table
  describe('Stock Table', () => {
    it('should display inventory items with names and quantities', () => {
      renderPage();
      expect(screen.getByText('Beras')).toBeInTheDocument();
      expect(screen.getByText('Minyak')).toBeInTheDocument();
      expect(screen.getByText('Garam')).toBeInTheDocument();
    });

    it('should show status badges (OK, Rendah, Habis)', () => {
      renderPage();
      expect(screen.getByText('OK')).toBeInTheDocument();
      expect(screen.getByText('Rendah')).toBeInTheDocument();
      expect(screen.getByText('Habis')).toBeInTheDocument();
    });

    it('should show Restock, Riwayat, Edit, Hapus action buttons', () => {
      renderPage();
      expect(screen.getAllByRole('button', { name: /restock/i }).length).toBe(3);
      expect(screen.getAllByRole('button', { name: /riwayat/i }).length).toBe(3);
      expect(screen.getAllByRole('button', { name: /edit/i }).length).toBe(3);
      expect(screen.getAllByRole('button', { name: /hapus/i }).length).toBe(3);
    });

    it('should display table column headers', () => {
      renderPage();
      expect(screen.getByText('Nama')).toBeInTheDocument();
      expect(screen.getByText('Stok')).toBeInTheDocument();
      expect(screen.getByText('Satuan')).toBeInTheDocument();
      expect(screen.getByText('Min.')).toBeInTheDocument();
      expect(screen.getByText('Status')).toBeInTheDocument();
    });
  });

  // S-011: Add Item Modal
  it('should open Tambah Item modal', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /tambah item/i }));
    // Modal opens with title "Tambah Item" (appears in both button and modal title)
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  // S-011: Restock Modal
  it('should open Restock modal', () => {
    renderPage();
    const restockButtons = screen.getAllByRole('button', { name: /restock/i });
    fireEvent.click(restockButtons[0]);
    expect(screen.getByText('Jumlah Restock')).toBeInTheDocument();
  });
});
