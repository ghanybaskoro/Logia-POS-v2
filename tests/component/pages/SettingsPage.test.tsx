/**
 * POS Settings Page (S-017) -- Phase B real render tests
 * Source: F-016, F-018, S-017
 * Route: /admin/settings
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import React from 'react';
import { DiscountType, DiscountAppliedTo } from '@/types/enums';

const { mockAddToast } = vi.hoisted(() => ({
  mockAddToast: vi.fn(),
}));

vi.mock('@/stores/uiStore', () => ({
  useUiStore: (selector: any) => selector({ addToast: mockAddToast }),
}));

vi.mock('@/utils/currency', () => ({
  formatRupiah: (n: number) => `Rp ${n.toLocaleString('id-ID')}`,
}));

vi.mock('@/utils/uuid', () => ({
  generateUUID: () => 'test-uuid',
}));

vi.mock('@/utils/date', () => ({
  nowISO: () => '2026-02-19T10:00:00Z',
}));

const mockSettings = {
  id: 's-1',
  ppnEnabled: true,
  ppnRate: 11,
  restaurantName: 'Warung Test',
  restaurantAddress: 'Jl. Test No.1',
  receiptFooter: 'Terima kasih!',
  showPpnOnReceipt: true,
  updatedAt: '2026-02-19T10:00:00Z',
};

const mockDiscounts = [
  { id: 'd-1', name: 'Promo 10%', type: DiscountType.Percentage, value: 10, appliedTo: DiscountAppliedTo.WholeOrder, isActive: true, createdAt: '', updatedAt: '' },
  { id: 'd-2', name: 'Potongan 5k', type: DiscountType.FixedAmount, value: 5000, appliedTo: DiscountAppliedTo.WholeOrder, isActive: false, createdAt: '', updatedAt: '' },
];

const mockPaymentMethods = [
  { id: 'pm-1', providerName: 'QRIS', methodType: 'qris', isEnabled: true, createdAt: '', updatedAt: '' },
  { id: 'pm-2', providerName: 'GoPay', methodType: 'ewallet', isEnabled: true, createdAt: '', updatedAt: '' },
];

vi.mock('dexie-react-hooks', () => ({
  useLiveQuery: (fn: any) => {
    const fnStr = fn.toString();
    if (fnStr.includes('settings')) return mockSettings;
    if (fnStr.includes('discounts')) return mockDiscounts;
    if (fnStr.includes('paymentMethodConfigs')) return mockPaymentMethods;
    return undefined;
  },
}));

vi.mock('@/db/database', () => ({
  db: {
    settings: { toArray: vi.fn(), update: vi.fn() },
    discounts: { toArray: vi.fn(), add: vi.fn(), update: vi.fn(), delete: vi.fn() },
    paymentMethodConfigs: { toArray: vi.fn(), update: vi.fn() },
  },
}));

import SettingsPage from '@/pages/admin/SettingsPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <SettingsPage />
    </MemoryRouter>,
  );
}

describe('SettingsPage (S-017)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // S-017: Header
  it('should display Pengaturan POS header', () => {
    renderPage();
    expect(screen.getByText('Pengaturan POS')).toBeInTheDocument();
  });

  // S-017: Tax / PPN Settings
  describe('PPN Settings', () => {
    it('should display Pajak (PPN) section', () => {
      renderPage();
      expect(screen.getByText('Pajak (PPN)')).toBeInTheDocument();
    });

    it('should have PPN Aktif toggle', () => {
      renderPage();
      expect(screen.getByText('PPN Aktif')).toBeInTheDocument();
    });

    it('should have PPN rate input', () => {
      renderPage();
      expect(screen.getByText('Tarif PPN (%)')).toBeInTheDocument();
    });

    it('should have show PPN on receipt toggle', () => {
      renderPage();
      expect(screen.getByText('Tampilkan PPN di struk')).toBeInTheDocument();
    });
  });

  // S-017: Payment Method Settings
  describe('Payment Method Settings', () => {
    it('should display Metode Pembayaran section', () => {
      renderPage();
      expect(screen.getByText('Metode Pembayaran')).toBeInTheDocument();
    });

    it('should display payment method providers', () => {
      renderPage();
      expect(screen.getByText('QRIS')).toBeInTheDocument();
      expect(screen.getByText('GoPay')).toBeInTheDocument();
    });

    it('should have enable/disable toggles for each payment method', () => {
      renderPage();
      const switches = screen.getAllByRole('switch');
      // PPN toggle + show on receipt + 2 payment methods + discount toggles = several
      expect(switches.length).toBeGreaterThanOrEqual(4);
    });
  });

  // S-017: Discount / Promo Management
  describe('Discount Management', () => {
    it('should display Diskon / Promo section', () => {
      renderPage();
      expect(screen.getByText('Diskon / Promo')).toBeInTheDocument();
    });

    it('should display discount items', () => {
      renderPage();
      expect(screen.getByText('Promo 10%')).toBeInTheDocument();
      expect(screen.getByText('Potongan 5k')).toBeInTheDocument();
    });

    it('should show active/inactive badges for discounts', () => {
      renderPage();
      expect(screen.getAllByText('Aktif').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('Nonaktif').length).toBeGreaterThanOrEqual(1);
    });

    it('should have Tambah button for new discount', () => {
      renderPage();
      expect(screen.getByRole('button', { name: /tambah/i })).toBeInTheDocument();
    });
  });

  // S-017: Restaurant Info
  describe('Restaurant Info', () => {
    it('should display Info Restoran section', () => {
      renderPage();
      expect(screen.getByText('Info Restoran')).toBeInTheDocument();
    });

    it('should have restaurant name and address fields', () => {
      renderPage();
      expect(screen.getByText('Nama Restoran')).toBeInTheDocument();
      expect(screen.getByText('Alamat')).toBeInTheDocument();
    });
  });

  // S-017: Receipt Settings
  it('should display Pengaturan Struk section', () => {
    renderPage();
    expect(screen.getByText('Pengaturan Struk')).toBeInTheDocument();
    expect(screen.getByText('Footer Struk')).toBeInTheDocument();
  });

  // S-017: Save Button
  it('should have Simpan Pengaturan button', () => {
    renderPage();
    expect(screen.getByRole('button', { name: /simpan pengaturan/i })).toBeInTheDocument();
  });
});
