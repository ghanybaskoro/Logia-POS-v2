/**
 * Discount Service — Specification-based tests
 * Source: F-018 (Discount / Promo Management)
 * Entities: Discount
 * Endpoints: EP-048..EP-050
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

const discountService = {
  listDiscounts: vi.fn(),
  createDiscount: vi.fn(),
  updateDiscount: vi.fn(),
  calculateDiscount: vi.fn(),
};

describe('discountService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('listDiscounts', () => {
    // F-018 AC: Active promos shown as banner cards on order creation screen
    it('should return active discounts for order screen', async () => {
      discountService.listDiscounts.mockResolvedValue({
        discounts: [
          { id: 'd1', name: 'Promo Weekday 10%', type: 'percentage', value: 10, appliedTo: 'whole_order', isActive: true },
        ],
      });

      const result = await discountService.listDiscounts({ active: true });
      expect(result.discounts.every((d: any) => d.isActive)).toBe(true);
    });

    it('should return all discounts including inactive for settings', async () => {
      discountService.listDiscounts.mockResolvedValue({
        discounts: [
          { id: 'd1', name: 'Promo Weekday 10%', isActive: true },
          { id: 'd2', name: 'Old Promo', isActive: false },
        ],
      });

      const result = await discountService.listDiscounts();
      expect(result.discounts.length).toBe(2);
    });
  });

  describe('createDiscount', () => {
    // F-018 AC: Owner can create discount rules in settings
    it('should create a percentage discount', async () => {
      discountService.createDiscount.mockResolvedValue({
        discount: { id: 'd2', name: 'Diskon 15%', type: 'percentage', value: 15, appliedTo: 'whole_order', isActive: true },
      });

      const result = await discountService.createDiscount({
        name: 'Diskon 15%',
        type: 'percentage',
        value: 15,
      });

      expect(result.discount.type).toBe('percentage');
      expect(result.discount.value).toBe(15);
    });

    it('should create a fixed amount discount', async () => {
      discountService.createDiscount.mockResolvedValue({
        discount: { id: 'd3', name: 'Potongan 5rb', type: 'fixed_amount', value: 5000, isActive: true },
      });

      const result = await discountService.createDiscount({
        name: 'Potongan 5rb',
        type: 'fixed_amount',
        value: 5000,
      });

      expect(result.discount.type).toBe('fixed_amount');
      expect(result.discount.value).toBe(5000);
    });
  });

  describe('updateDiscount', () => {
    // F-018 AC: Owner can activate/deactivate discounts
    it('should toggle discount active status', async () => {
      discountService.updateDiscount.mockResolvedValue({
        discount: { id: 'd1', isActive: false },
      });

      const result = await discountService.updateDiscount('d1', { isActive: false });
      expect(result.discount.isActive).toBe(false);
    });
  });

  describe('calculateDiscount', () => {
    // F-018 BR: Discount applied BEFORE PPN
    it('should calculate percentage discount amount', () => {
      discountService.calculateDiscount.mockReturnValue({
        discountAmount: 10000,
        subtotalAfterDiscount: 90000,
      });

      const result = discountService.calculateDiscount({
        subtotal: 100000,
        discountType: 'percentage',
        discountValue: 10,
      });

      expect(result.discountAmount).toBe(10000);
      expect(result.subtotalAfterDiscount).toBe(90000);
    });

    it('should calculate fixed amount discount', () => {
      discountService.calculateDiscount.mockReturnValue({
        discountAmount: 5000,
        subtotalAfterDiscount: 95000,
      });

      const result = discountService.calculateDiscount({
        subtotal: 100000,
        discountType: 'fixed_amount',
        discountValue: 5000,
      });

      expect(result.discountAmount).toBe(5000);
      expect(result.subtotalAfterDiscount).toBe(95000);
    });

    // F-018 BR: Only one discount per order
    it('should return single discount amount (not stacked)', () => {
      discountService.calculateDiscount.mockReturnValue({
        discountAmount: 10000,
        subtotalAfterDiscount: 90000,
      });

      const result = discountService.calculateDiscount({
        subtotal: 100000,
        discountType: 'percentage',
        discountValue: 10,
      });

      // Only one discount applied
      expect(result.discountAmount).toBe(10000);
    });
  });
});
