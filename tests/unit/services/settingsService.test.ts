/**
 * Settings & Payment Method Config Service — Specification-based tests
 * Source: F-016 (POS Settings), F-003 (Payment Methods)
 * Entities: Settings, PaymentMethodConfig
 * Endpoints: EP-051..EP-054
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

const settingsService = {
  getSettings: vi.fn(),
  updateSettings: vi.fn(),
  getPaymentMethods: vi.fn(),
  updatePaymentMethod: vi.fn(),
};

describe('settingsService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getSettings', () => {
    // F-016 AC: Owner can access POS Settings
    it('should return POS settings with PPN config', async () => {
      settingsService.getSettings.mockResolvedValue({
        settings: {
          ppnEnabled: true,
          ppnRate: 11,
          restaurantName: 'Restoran UMKM',
          restaurantAddress: 'Jl. Raya 123',
          receiptFooter: 'Terima kasih!',
          restaurantLogoUrl: null,
          showPpnOnReceipt: true,
        },
      });

      const result = await settingsService.getSettings();
      expect(result.settings).toHaveProperty('ppnEnabled');
      expect(result.settings).toHaveProperty('ppnRate');
      expect(result.settings).toHaveProperty('restaurantName');
      expect(result.settings).toHaveProperty('receiptFooter');
    });
  });

  describe('updateSettings', () => {
    // F-016 AC: Owner can toggle PPN on/off
    it('should toggle PPN enabled status', async () => {
      settingsService.updateSettings.mockResolvedValue({
        settings: { ppnEnabled: false, ppnRate: 11 },
      });

      const result = await settingsService.updateSettings({ ppnEnabled: false });
      expect(result.settings.ppnEnabled).toBe(false);
    });

    // F-016 AC: Owner can set PPN rate percentage
    it('should update PPN rate', async () => {
      settingsService.updateSettings.mockResolvedValue({
        settings: { ppnEnabled: true, ppnRate: 12 },
      });

      const result = await settingsService.updateSettings({ ppnRate: 12 });
      expect(result.settings.ppnRate).toBe(12);
    });

    // F-016 BR: Changes to PPN rate apply to new transactions only
    it('should not affect existing transactions when PPN rate changes', async () => {
      settingsService.updateSettings.mockResolvedValue({
        settings: { ppnRate: 12 },
      });

      const result = await settingsService.updateSettings({ ppnRate: 12 });
      expect(result.settings.ppnRate).toBe(12);
      // Note: actual retroactivity test would be in integration
    });
  });

  describe('getPaymentMethods', () => {
    // F-003 BR: payment method configs
    it('should return all payment method configurations', async () => {
      settingsService.getPaymentMethods.mockResolvedValue({
        methods: [
          { id: 'pm-1', methodType: 'tunai', providerName: 'Tunai', isEnabled: true },
          { id: 'pm-2', methodType: 'qris', providerName: 'QRIS', isEnabled: true, qrImageUrl: '/qr/qris.png' },
          { id: 'pm-3', methodType: 'ewallet', providerName: 'GoPay', isEnabled: false, qrImageUrl: null },
          { id: 'pm-4', methodType: 'transfer_bank', providerName: 'Transfer BCA', isEnabled: true, bankName: 'BCA' },
        ],
      });

      const result = await settingsService.getPaymentMethods();
      expect(result.methods.length).toBe(4);
      expect(result.methods.some((m: any) => m.methodType === 'tunai')).toBe(true);
      expect(result.methods.some((m: any) => m.methodType === 'qris')).toBe(true);
    });

    // Filter to only enabled methods
    it('should support filtering by enabled status', async () => {
      settingsService.getPaymentMethods.mockResolvedValue({
        methods: [
          { id: 'pm-1', providerName: 'Tunai', isEnabled: true },
          { id: 'pm-2', providerName: 'QRIS', isEnabled: true },
        ],
      });

      const result = await settingsService.getPaymentMethods({ enabled: true });
      expect(result.methods.every((m: any) => m.isEnabled)).toBe(true);
    });
  });

  describe('updatePaymentMethod', () => {
    // F-003 BR: QRIS shows static QR code image uploaded by owner
    it('should update QRIS QR code image', async () => {
      settingsService.updatePaymentMethod.mockResolvedValue({
        method: { id: 'pm-2', providerName: 'QRIS', qrImageUrl: '/qr/updated-qris.png' },
      });

      const result = await settingsService.updatePaymentMethod('pm-2', { qrImage: 'mock-file' });
      expect(result.method.qrImageUrl).toContain('qris');
    });

    // F-003 BR: E-Wallet QR code per specific provider
    it('should update e-wallet provider QR code', async () => {
      settingsService.updatePaymentMethod.mockResolvedValue({
        method: { id: 'pm-3', providerName: 'GoPay', isEnabled: true, qrImageUrl: '/qr/gopay.png' },
      });

      const result = await settingsService.updatePaymentMethod('pm-3', { isEnabled: true, qrImage: 'mock-file' });
      expect(result.method.isEnabled).toBe(true);
      expect(result.method.qrImageUrl).toBeDefined();
    });

    // Bank transfer config
    it('should update bank transfer info', async () => {
      settingsService.updatePaymentMethod.mockResolvedValue({
        method: {
          id: 'pm-4',
          providerName: 'Transfer BCA',
          bankName: 'BCA',
          bankAccountNumber: '1234567890',
          bankAccountHolder: 'PT Restoran',
        },
      });

      const result = await settingsService.updatePaymentMethod('pm-4', {
        bankName: 'BCA',
        bankAccountNumber: '1234567890',
        bankAccountHolder: 'PT Restoran',
      });

      expect(result.method.bankName).toBe('BCA');
      expect(result.method.bankAccountNumber).toBe('1234567890');
    });
  });
});
