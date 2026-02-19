/**
 * Open Shift Page (S-014) — Phase B real render tests
 * Source: F-015, S-014, UF-007
 * Route: /pos/shift/open
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import React from 'react';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate };
});

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    user: { id: 'u1', displayName: 'Kasir Budi', role: 'waiter-cashier' },
  }),
}));

// Use vi.hoisted to define mocks that can be referenced in vi.mock factories
const { mockVerify, mockOpenShift, mockAddToast } = vi.hoisted(() => ({
  mockVerify: vi.fn(),
  mockOpenShift: vi.fn(),
  mockAddToast: vi.fn(),
}));

vi.mock('@/hooks/usePinGate', () => ({
  usePinGate: () => ({
    verify: mockVerify,
    lockedMinutes: null,
    error: null,
    verifying: false,
  }),
}));

vi.mock('@/services/shiftService', () => ({
  shiftService: {
    openShift: mockOpenShift,
  },
}));

vi.mock('@/stores/uiStore', () => ({
  useUiStore: (selector: any) => selector({ addToast: mockAddToast }),
}));

vi.mock('@/utils/currency', () => ({
  formatRupiah: (n: number) => `Rp ${n.toLocaleString('id-ID')}`,
}));

vi.mock('@/utils/date', () => ({
  formatDateTime: () => '19/02/2026 10:00',
}));

import OpenShiftPage from '@/pages/pos/OpenShiftPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <OpenShiftPage />
    </MemoryRouter>,
  );
}

describe('OpenShiftPage (S-014)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // S-014: Shift Header
  it('should display header with Buka Kasir title', () => {
    renderPage();
    expect(screen.getByText('Buka Kasir')).toBeInTheDocument();
  });

  it('should display cashier name', () => {
    renderPage();
    expect(screen.getByText(/Kasir Budi/)).toBeInTheDocument();
  });

  // S-014: PIN Verification
  describe('PIN Verification', () => {
    it('should show Verifikasi PIN step first', () => {
      renderPage();
      expect(screen.getByText('Verifikasi PIN')).toBeInTheDocument();
    });

    it('should have PIN input field', () => {
      renderPage();
      expect(screen.getByPlaceholderText('Masukkan PIN')).toBeInTheDocument();
    });

    it('should have Verifikasi button', () => {
      renderPage();
      expect(screen.getByRole('button', { name: /verifikasi/i })).toBeInTheDocument();
    });

    it('should disable Verifikasi button when PIN is empty', () => {
      renderPage();
      expect(screen.getByRole('button', { name: /verifikasi/i })).toBeDisabled();
    });

    it('should advance to balance step on successful PIN verification', async () => {
      mockVerify.mockResolvedValue(true);
      renderPage();

      fireEvent.change(screen.getByPlaceholderText('Masukkan PIN'), { target: { value: '1234' } });
      fireEvent.click(screen.getByRole('button', { name: /verifikasi/i }));

      await waitFor(() => {
        expect(screen.getByText('Modal Awal Operasional')).toBeInTheDocument();
      });
    });
  });

  // S-014: Opening Balance Input
  describe('Opening Balance', () => {
    it('should not show balance input before PIN is verified', () => {
      renderPage();
      expect(screen.queryByText('Modal Awal Operasional')).not.toBeInTheDocument();
    });
  });

  // S-014: Confirm Button
  describe('Confirm', () => {
    it('should show Buka Shift button after PIN verified', async () => {
      mockVerify.mockResolvedValue(true);
      renderPage();

      fireEvent.change(screen.getByPlaceholderText('Masukkan PIN'), { target: { value: '1234' } });
      fireEvent.click(screen.getByRole('button', { name: /verifikasi/i }));

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /buka shift/i })).toBeInTheDocument();
      });
    });
  });
});
