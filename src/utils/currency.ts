// Rupiah formatting utilities

import { CURRENCY_LOCALE, CURRENCY_CODE } from '../config/constants';

const rupiahFormatter = new Intl.NumberFormat(CURRENCY_LOCALE, {
  style: 'currency',
  currency: CURRENCY_CODE,
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/**
 * Format a number as Indonesian Rupiah.
 * Example: 25000 -> "Rp 25.000"
 */
export function formatRupiah(amount: number): string {
  return rupiahFormatter.format(amount);
}

/**
 * Parse a Rupiah string back to a number.
 * Strips "Rp", dots, and spaces.
 */
export function parseRupiah(value: string): number {
  const cleaned = value.replace(/[Rp\s.]/g, '');
  const result = parseInt(cleaned, 10);
  return isNaN(result) ? 0 : result;
}

/**
 * Calculate PPN amount from subtotal and rate.
 * PPN formula: subtotalAfterDiscount * (ppnRate / 100)
 */
export function calculatePpn(subtotalAfterDiscount: number, ppnRate: number): number {
  return Math.round(subtotalAfterDiscount * (ppnRate / 100));
}

/**
 * Calculate grand total: subtotalAfterDiscount + ppnAmount.
 */
export function calculateGrandTotal(subtotalAfterDiscount: number, ppnAmount: number): number {
  return subtotalAfterDiscount + ppnAmount;
}

/**
 * Calculate discount amount based on type and value.
 */
export function calculateDiscountAmount(
  subtotal: number,
  discountType: 'percentage' | 'fixed_amount',
  discountValue: number,
): number {
  if (discountType === 'percentage') {
    return Math.round(subtotal * (discountValue / 100));
  }
  return Math.min(discountValue, subtotal);
}
