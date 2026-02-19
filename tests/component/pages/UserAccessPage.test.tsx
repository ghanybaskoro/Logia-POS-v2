/**
 * User & Access Control Page (S-013) -- Phase B real render tests
 * Source: F-008, F-009, S-013, UF-004
 * Route: /admin/users
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import React from 'react';
import { UserRole } from '@/types/enums';

const { mockAddToast } = vi.hoisted(() => ({
  mockAddToast: vi.fn(),
}));

vi.mock('@/stores/uiStore', () => ({
  useUiStore: (selector: any) => selector({ addToast: mockAddToast }),
}));

vi.mock('@/config/permissions', () => ({
  PERMISSION_DEFINITIONS: [
    { key: 'orders.create', label: 'Buat Pesanan', description: 'Dapat membuat pesanan baru' },
    { key: 'orders.cancel', label: 'Batalkan Pesanan', description: 'Dapat membatalkan pesanan' },
  ],
  DEFAULT_PERMISSIONS: {
    'waiter-cashier': { 'orders.create': true, 'orders.cancel': false },
  },
}));

const mockUsers = [
  { id: 'u1', username: 'admin', displayName: 'Owner', role: UserRole.Owner, isActive: true, pin: null, lastLoginAt: null, createdAt: '', updatedAt: '' },
  { id: 'u2', username: 'budi', displayName: 'Kasir Budi', role: UserRole.WaiterCashier, isActive: true, pin: 'hash', lastLoginAt: '2026-02-19T10:00:00Z', createdAt: '', updatedAt: '' },
  { id: 'u3', username: 'andi', displayName: 'Chef Andi', role: UserRole.Chef, isActive: false, pin: null, lastLoginAt: null, createdAt: '', updatedAt: '' },
];

vi.mock('dexie-react-hooks', () => ({
  useLiveQuery: () => mockUsers,
}));

vi.mock('@/db/database', () => ({
  db: {
    users: { toArray: vi.fn(), add: vi.fn(), update: vi.fn(), where: vi.fn().mockReturnThis(), equals: vi.fn().mockReturnThis(), first: vi.fn() },
    userPermissions: { where: vi.fn().mockReturnThis(), equals: vi.fn().mockReturnThis(), toArray: vi.fn().mockResolvedValue([]), delete: vi.fn(), bulkAdd: vi.fn() },
  },
}));

vi.mock('@/utils/uuid', () => ({
  generateUUID: () => 'test-uuid',
}));

vi.mock('@/utils/date', () => ({
  nowISO: () => '2026-02-19T10:00:00Z',
}));

import UserAccessPage from '@/pages/admin/UserAccessPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <UserAccessPage />
    </MemoryRouter>,
  );
}

describe('UserAccessPage (S-013)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // S-013: Toolbar
  describe('Toolbar', () => {
    it('should have Tambah Pengguna button', () => {
      renderPage();
      expect(screen.getByRole('button', { name: /tambah pengguna/i })).toBeInTheDocument();
    });

    it('should have search bar', () => {
      renderPage();
      expect(screen.getByPlaceholderText('Cari pengguna...')).toBeInTheDocument();
    });

    it('should have role filter', () => {
      renderPage();
      expect(screen.getByText('Semua Role')).toBeInTheDocument();
    });
  });

  // S-013: User List
  describe('User List', () => {
    it('should display user names and usernames', () => {
      renderPage();
      // "Owner" text appears in multiple places (role filter, role badge, display name)
      expect(screen.getAllByText('Owner').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('Kasir Budi')).toBeInTheDocument();
      expect(screen.getByText('Chef Andi')).toBeInTheDocument();
      expect(screen.getByText('admin')).toBeInTheDocument();
      expect(screen.getByText('budi')).toBeInTheDocument();
    });

    it('should display role badges', () => {
      renderPage();
      expect(screen.getAllByText('Kasir').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('Chef').length).toBeGreaterThanOrEqual(1);
    });

    it('should display active/inactive status badges', () => {
      renderPage();
      expect(screen.getAllByText('Aktif').length).toBeGreaterThanOrEqual(2);
      expect(screen.getByText('Nonaktif')).toBeInTheDocument();
    });

    it('should have Edit button for each user', () => {
      renderPage();
      expect(screen.getAllByRole('button', { name: /edit/i }).length).toBe(3);
    });

    it('should have Hak Akses button for non-owner users', () => {
      renderPage();
      expect(screen.getAllByRole('button', { name: /hak akses/i }).length).toBe(2);
    });
  });

  // S-013: Table headers
  it('should display table column headers', () => {
    renderPage();
    expect(screen.getByText('Nama')).toBeInTheDocument();
    expect(screen.getByText('Username')).toBeInTheDocument();
    expect(screen.getByText('Role')).toBeInTheDocument();
    expect(screen.getByText('Status')).toBeInTheDocument();
  });

  // S-013: User Form
  it('should open user form modal on Tambah Pengguna click', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /tambah pengguna/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Nama Lengkap')).toBeInTheDocument();
    expect(screen.getByText('Password')).toBeInTheDocument();
  });
});
