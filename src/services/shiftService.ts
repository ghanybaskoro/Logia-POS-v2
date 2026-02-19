import { db } from '@/db/database';
import { generateUUID } from '@/utils/uuid';
import { nowISO } from '@/utils/date';
import { SHIFT_NUMBER_PREFIX } from '@/config/constants';
import { ShiftStatus } from '@/types/enums';
import type { Shift } from '@/types/entities';
import { useShiftStore } from '@/stores/shiftStore';

function generateShiftNumber(): string {
  const ts = Date.now().toString(36).toUpperCase();
  return `${SHIFT_NUMBER_PREFIX}-${ts}`;
}

export const shiftService = {
  async openShift(cashierId: string, openingBalance: number): Promise<Shift> {
    const now = nowISO();

    // Check for existing open shift
    const existing = await db.shifts
      .where('[cashierId+status]')
      .equals([cashierId, ShiftStatus.Open])
      .first()
      .catch(() => null);

    // Fallback check
    if (!existing) {
      const allShifts = await db.shifts.where('cashierId').equals(cashierId).toArray();
      const openShift = allShifts.find((s) => s.status === ShiftStatus.Open);
      if (openShift) throw new Error('Shift sudah dibuka');
    } else {
      throw new Error('Shift sudah dibuka');
    }

    const shift: Shift = {
      id: generateUUID(),
      shiftNumber: generateShiftNumber(),
      cashierId,
      openingBalance,
      startTime: now,
      endTime: null,
      cashSalesTotal: 0,
      digitalSalesTotal: 0,
      totalRevenue: 0,
      voidCount: 0,
      voidTotal: 0,
      discountTotal: 0,
      transactionCount: 0,
      expectedCash: null,
      actualCash: null,
      discrepancy: null,
      closingNotes: null,
      status: ShiftStatus.Open,
      createdAt: now,
      updatedAt: now,
    };

    await db.shifts.add(shift);
    useShiftStore.getState().setActiveShift(shift);

    return shift;
  },

  async closeShift(
    shiftId: string,
    actualCash: number,
    closingNotes?: string,
  ): Promise<Shift> {
    const now = nowISO();
    const shift = await db.shifts.get(shiftId);
    if (!shift) throw new Error('Shift not found');

    const expectedCash = shift.openingBalance + shift.cashSalesTotal;
    const discrepancy = actualCash - expectedCash;

    const updates: Partial<Shift> = {
      endTime: now,
      expectedCash,
      actualCash,
      discrepancy,
      closingNotes: closingNotes || null,
      status: ShiftStatus.Closed,
      updatedAt: now,
    };

    await db.shifts.update(shiftId, updates);
    useShiftStore.getState().setActiveShift(null);

    return { ...shift, ...updates } as Shift;
  },

  async getShiftTransactions(shiftId: string) {
    return db.transactions.where('shiftId').equals(shiftId).toArray();
  },
};
