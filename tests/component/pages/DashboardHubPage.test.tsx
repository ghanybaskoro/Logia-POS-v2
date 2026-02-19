/**
 * Dashboard Hub Page (S-016) — Phase B real render tests
 * Source: F-009, S-016, UF-005
 * Route: /dashboard
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import React from 'react';
import { UserRole } from '@/types/enums';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate };
});

const mockUser = vi.fn();
const mockHasActiveShift = vi.fn();
const mockHasPermission = vi.fn();

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ user: mockUser() }),
}));

vi.mock('@/hooks/useShift', () => ({
  useShift: () => ({ hasActiveShift: mockHasActiveShift(), activeShift: null }),
}));

vi.mock('@/hooks/usePermissions', () => ({
  usePermissions: () => ({ hasPermission: mockHasPermission() }),
}));

vi.mock('@/utils/date', () => ({
  formatDate: vi.fn().mockReturnValue('19/02/2026'),
}));

import DashboardHubPage from '@/pages/dashboard/DashboardHubPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <DashboardHubPage />
    </MemoryRouter>,
  );
}

describe('DashboardHubPage (S-016)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockHasActiveShift.mockReturnValue(false);
    mockHasPermission.mockReturnValue(() => true);
  });

  // S-016: Welcome Header with user display name
  it('should display greeting with user display name', () => {
    mockUser.mockReturnValue({
      id: 'u1', displayName: 'Admin', role: UserRole.Owner, username: 'admin',
    });
    renderPage();
    expect(screen.getByText(/Halo, Admin!/)).toBeInTheDocument();
  });

  // F-009 AC: Logged-in users name is displayed in the interface
  it('should display current user name in header', () => {
    mockUser.mockReturnValue({
      id: 'u1', displayName: 'Kasir Budi', role: UserRole.WaiterCashier, username: 'budi',
    });
    renderPage();
    expect(screen.getByText(/Kasir Budi/)).toBeInTheDocument();
  });

  // S-016: Shift status indicator
  it('should show Shift Aktif badge when shift is open', () => {
    mockUser.mockReturnValue({
      id: 'u1', displayName: 'Budi', role: UserRole.WaiterCashier, username: 'budi',
    });
    mockHasActiveShift.mockReturnValue(true);
    renderPage();
    expect(screen.getByText('Shift Aktif')).toBeInTheDocument();
  });

  it('should not show Shift Aktif badge when no active shift', () => {
    mockUser.mockReturnValue({
      id: 'u1', displayName: 'Budi', role: UserRole.WaiterCashier, username: 'budi',
    });
    mockHasActiveShift.mockReturnValue(false);
    renderPage();
    expect(screen.queryByText('Shift Aktif')).not.toBeInTheDocument();
  });

  // F-009 AC: Dashboard Hub shows role-appropriate menu cards
  describe('waiter-cashier role', () => {
    beforeEach(() => {
      mockUser.mockReturnValue({
        id: 'u1', displayName: 'Budi', role: UserRole.WaiterCashier, username: 'budi',
      });
    });

    it('should show Buka Kasir card', () => {
      renderPage();
      expect(screen.getByText('Buka Kasir')).toBeInTheDocument();
    });

    it('should show POS Kasir card', () => {
      renderPage();
      expect(screen.getByText('POS Kasir')).toBeInTheDocument();
    });

    it('should show Tutup Kasir card', () => {
      renderPage();
      expect(screen.getByText('Tutup Kasir')).toBeInTheDocument();
    });

    it('should show Peta Meja card', () => {
      renderPage();
      expect(screen.getByText('Peta Meja')).toBeInTheDocument();
    });
  });

  describe('chef role', () => {
    beforeEach(() => {
      mockUser.mockReturnValue({
        id: 'u2', displayName: 'Chef Andi', role: UserRole.Chef, username: 'andi',
      });
    });

    it('should show Dapur card', () => {
      renderPage();
      expect(screen.getByText('Dapur')).toBeInTheDocument();
    });

    it('should show Resep Masakan card', () => {
      renderPage();
      expect(screen.getByText('Resep Masakan')).toBeInTheDocument();
    });
  });

  describe('owner role', () => {
    beforeEach(() => {
      mockUser.mockReturnValue({
        id: 'u3', displayName: 'Owner', role: UserRole.Owner, username: 'owner',
      });
    });

    it('should show all module cards for owner', () => {
      renderPage();
      expect(screen.getByText('Dashboard Bisnis')).toBeInTheDocument();
      expect(screen.getByText('Buka Kasir')).toBeInTheDocument();
      expect(screen.getByText('POS Kasir')).toBeInTheDocument();
      expect(screen.getByText('Dapur')).toBeInTheDocument();
      expect(screen.getByText('Kelola Menu')).toBeInTheDocument();
      expect(screen.getByText('Kelola Resep')).toBeInTheDocument();
      expect(screen.getByText('Kelola Stok')).toBeInTheDocument();
      expect(screen.getByText('Riwayat Transaksi')).toBeInTheDocument();
      expect(screen.getByText('Kelola Pengguna')).toBeInTheDocument();
      expect(screen.getByText('Pengaturan POS')).toBeInTheDocument();
    });
  });

  // Should return null when no user
  it('should render nothing when user is null', () => {
    mockUser.mockReturnValue(null);
    const { container } = renderPage();
    expect(container.innerHTML).toBe('');
  });
});
