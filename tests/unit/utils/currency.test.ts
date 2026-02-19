/**
 * Currency Utility — Phase B real implementation tests
 * Source: F-003 (Payment), F-015 (Shift), S-014, S-015, S-004
 * Used across payment, shift, and receipt screens for Rupiah formatting
 */
import { describe, it, expect } from 'vitest';
import {
  formatRupiah,
  parseRupiah,
  calculatePpn,
  calculateGrandTotal,
  calculateDiscountAmount,
} from '@/utils/currency';

describe('formatRupiah', () => {
  it('should format number as Rupiah with dot separators', () => {
    const result = formatRupiah(100000);
    // id-ID locale formats as "Rp 100.000" (non-breaking space may vary)
    expect(result).toContain('Rp');
    expect(result).toContain('100');
  });

  it('should handle zero amount', () => {
    const result = formatRupiah(0);
    expect(result).toContain('Rp');
    expect(result).toContain('0');
  });

  it('should handle large amounts with millions', () => {
    const result = formatRupiah(1500000);
    expect(result).toContain('Rp');
    expect(result).toContain('1.500.000');
  });

  it('should handle negative amounts for discrepancy display', () => {
    const result = formatRupiah(-50000);
    expect(result).toContain('Rp');
    expect(result).toContain('50.000');
  });
});

describe('parseRupiah', () => {
  it('should parse Rupiah string back to number', () => {
    expect(parseRupiah('Rp 100.000')).toBe(100000);
  });

  it('should return 0 for invalid input', () => {
    expect(parseRupiah('abc')).toBe(0);
  });
});

describe('calculatePpn', () => {
  // F-016 AC: PPN calculated on subtotal after discount
  it('should calculate PPN at given rate', () => {
    expect(calculatePpn(100000, 11)).toBe(11000);
  });

  it('should return 0 for zero subtotal', () => {
    expect(calculatePpn(0, 11)).toBe(0);
  });

  it('should round PPN to nearest integer', () => {
    // 55555 * 11/100 = 6111.05 -> 6111
    expect(calculatePpn(55555, 11)).toBe(6111);
  });
});

describe('calculateGrandTotal', () => {
  it('should sum subtotal after discount and PPN', () => {
    expect(calculateGrandTotal(100000, 11000)).toBe(111000);
  });
});

describe('calculateDiscountAmount', () => {
  // F-018: Discount calculation
  it('should calculate percentage discount', () => {
    expect(calculateDiscountAmount(200000, 'percentage', 10)).toBe(20000);
  });

  it('should calculate fixed amount discount', () => {
    expect(calculateDiscountAmount(200000, 'fixed_amount', 15000)).toBe(15000);
  });

  it('should cap fixed discount at subtotal', () => {
    expect(calculateDiscountAmount(10000, 'fixed_amount', 15000)).toBe(10000);
  });
});
