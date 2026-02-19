/**
 * Menu Management Page (S-009) -- Phase B real render tests
 * Source: F-005, F-014, S-009, UF-002
 * Route: /admin/menu
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import React from 'react';

const { mockAddToast } = vi.hoisted(() => ({
  mockAddToast: vi.fn(),
}));

vi.mock('@/stores/uiStore', () => ({
  useUiStore: (selector: any) => selector({ addToast: mockAddToast }),
}));

const mockMenuItems = [
  { id: 'mi-1', name: 'Nasi Goreng', price: 25000, categoryId: 'cat-1', isAvailable: true, description: null, imageUrl: null, createdAt: '', updatedAt: '' },
  { id: 'mi-2', name: 'Mie Ayam', price: 20000, categoryId: 'cat-1', isAvailable: false, description: null, imageUrl: null, createdAt: '', updatedAt: '' },
];

const mockCategories = [
  { id: 'cat-1', name: 'Makanan', createdAt: '', updatedAt: '' },
];

vi.mock('dexie-react-hooks', () => ({
  useLiveQuery: (fn: any) => {
    const fnStr = fn.toString();
    if (fnStr.includes('menuItems')) return mockMenuItems;
    if (fnStr.includes('categories')) return mockCategories;
    return undefined;
  },
}));

vi.mock('@/db/database', () => ({
  db: {
    menuItems: { toArray: vi.fn(), add: vi.fn(), update: vi.fn(), delete: vi.fn() },
    categories: { toArray: vi.fn() },
  },
}));

vi.mock('@/utils/uuid', () => ({
  generateUUID: () => 'test-uuid',
}));

vi.mock('@/utils/date', () => ({
  nowISO: () => '2026-02-19T10:00:00Z',
}));

vi.mock('@/utils/currency', () => ({
  formatRupiah: (n: number) => `Rp ${n.toLocaleString('id-ID')}`,
}));

import MenuManagementPage from '@/pages/admin/MenuManagementPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <MenuManagementPage />
    </MemoryRouter>,
  );
}

describe('MenuManagementPage (S-009)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // S-009: Toolbar
  describe('Toolbar', () => {
    it('should have Tambah Menu button', () => {
      renderPage();
      expect(screen.getByRole('button', { name: /tambah menu/i })).toBeInTheDocument();
    });

    it('should have search bar', () => {
      renderPage();
      expect(screen.getByPlaceholderText('Cari menu...')).toBeInTheDocument();
    });

    it('should have category filter', () => {
      renderPage();
      expect(screen.getByText('Semua Kategori')).toBeInTheDocument();
    });
  });

  // S-009: Menu List
  describe('Menu List', () => {
    it('should display menu items with name and price', () => {
      renderPage();
      expect(screen.getByText('Nasi Goreng')).toBeInTheDocument();
      expect(screen.getByText('Mie Ayam')).toBeInTheDocument();
      expect(screen.getByText('Rp 25.000')).toBeInTheDocument();
      expect(screen.getByText('Rp 20.000')).toBeInTheDocument();
    });

    it('should display category name per item', () => {
      renderPage();
      expect(screen.getAllByText('Makanan').length).toBeGreaterThanOrEqual(2);
    });

    it('should have Edit and Hapus buttons per row', () => {
      renderPage();
      expect(screen.getAllByRole('button', { name: /edit/i }).length).toBe(2);
      expect(screen.getAllByRole('button', { name: /hapus/i }).length).toBe(2);
    });

    it('should have availability toggles', () => {
      renderPage();
      const switches = screen.getAllByRole('switch');
      expect(switches.length).toBe(2);
    });
  });

  // S-009: Table headers
  it('should display table column headers', () => {
    renderPage();
    expect(screen.getByText('Nama')).toBeInTheDocument();
    expect(screen.getByText('Kategori')).toBeInTheDocument();
    expect(screen.getByText('Harga')).toBeInTheDocument();
    expect(screen.getByText('Tersedia')).toBeInTheDocument();
    expect(screen.getByText('Aksi')).toBeInTheDocument();
  });

  // S-009: Form Modal
  it('should open form modal on Tambah Menu click', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /tambah menu/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
