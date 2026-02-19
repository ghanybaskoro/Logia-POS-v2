import { db } from '@/db/database';
import { generateUUID } from '@/utils/uuid';
import { nowISO } from '@/utils/date';
import { TRANSACTION_NUMBER_PREFIX } from '@/config/constants';
import type { Transaction, Order, Settings } from '@/types/entities';
import { orderService } from './orderService';
import { useShiftStore } from '@/stores/shiftStore';

function generateTransactionNumber(): string {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).substring(2, 5).toUpperCase();
  return `${TRANSACTION_NUMBER_PREFIX}-${ts}-${rand}`;
}

export interface PaymentData {
  orderId: string;
  paymentMethod: string;
  amountPaid: number;
  digitalPaymentRef?: string;
  transferProofUrl?: string;
  discountId?: string;
  discountName?: string;
  discountAmount?: number;
}

export interface PaymentResult {
  transaction: Transaction;
  changeAmount: number;
}

export const paymentService = {
  async getSettings(): Promise<Settings | undefined> {
    const allSettings = await db.settings.toArray();
    return allSettings[0];
  },

  calculateBreakdown(
    subtotal: number,
    discountAmount: number,
    ppnEnabled: boolean,
    ppnRate: number,
  ) {
    const subtotalAfterDiscount = subtotal - discountAmount;
    const ppnAmount = ppnEnabled ? Math.round(subtotalAfterDiscount * ppnRate / 100) : 0;
    const grandTotal = subtotalAfterDiscount + ppnAmount;
    return { subtotalAfterDiscount, ppnAmount, grandTotal };
  },

  async processPayment(data: PaymentData): Promise<PaymentResult> {
    const now = nowISO();
    const order = await db.orders.get(data.orderId);
    if (!order) throw new Error('Order not found');

    const settings = await this.getSettings();
    const ppnEnabled = settings?.ppnEnabled ?? true;
    const ppnRate = settings?.ppnRate ?? 11;

    const table = await db.diningTables.get(order.tableId);
    const tableNumber = table?.number ?? 0;

    const discountAmount = data.discountAmount || order.discountAmount || 0;
    const { subtotalAfterDiscount, ppnAmount, grandTotal } = this.calculateBreakdown(
      order.subtotal,
      discountAmount,
      ppnEnabled,
      ppnRate,
    );

    const changeAmount = Math.max(0, data.amountPaid - grandTotal);

    const activeShift = useShiftStore.getState().activeShift;
    if (!activeShift) throw new Error('No active shift');

    const transaction: Transaction = {
      id: generateUUID(),
      transactionNumber: generateTransactionNumber(),
      orderId: data.orderId,
      shiftId: activeShift.id,
      cashierId: activeShift.cashierId,
      tableNumber,
      subtotal: order.subtotal,
      discountName: data.discountName || null,
      discountAmount,
      subtotalAfterDiscount,
      ppnRate,
      ppnAmount,
      grandTotal,
      paymentMethod: data.paymentMethod,
      digitalPaymentRef: data.digitalPaymentRef || null,
      transferProofUrl: data.transferProofUrl || null,
      amountPaid: data.amountPaid,
      changeAmount,
      isVoided: false,
      createdAt: now,
      updatedAt: now,
    };

    await db.transaction('rw', [db.transactions, db.orders, db.shifts], async () => {
      await db.transactions.add(transaction);

      // Update order with discount if applicable
      if (data.discountId) {
        await db.orders.update(data.orderId, {
          discountId: data.discountId,
          discountAmount,
          updatedAt: now,
        });
      }

      // Update shift totals
      const isCash = data.paymentMethod === 'Tunai';
      await db.shifts.update(activeShift.id, {
        cashSalesTotal: activeShift.cashSalesTotal + (isCash ? grandTotal : 0),
        digitalSalesTotal: activeShift.digitalSalesTotal + (isCash ? 0 : grandTotal),
        totalRevenue: activeShift.totalRevenue + grandTotal,
        transactionCount: activeShift.transactionCount + 1,
        discountTotal: activeShift.discountTotal + discountAmount,
        updatedAt: now,
      });
    });

    // Update Zustand shift store
    const shiftStore = useShiftStore.getState();
    const isCash = data.paymentMethod === 'Tunai';
    shiftStore.updateShiftTotals({
      cashSalesTotal: (activeShift.cashSalesTotal || 0) + (isCash ? grandTotal : 0),
      digitalSalesTotal: (activeShift.digitalSalesTotal || 0) + (isCash ? 0 : grandTotal),
      totalRevenue: (activeShift.totalRevenue || 0) + grandTotal,
      transactionCount: (activeShift.transactionCount || 0) + 1,
      discountTotal: (activeShift.discountTotal || 0) + discountAmount,
    });

    // Mark order as paid
    await orderService.markPaid(data.orderId);

    return { transaction, changeAmount };
  },
};
