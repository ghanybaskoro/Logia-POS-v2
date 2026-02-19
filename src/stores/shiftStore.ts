import { create } from 'zustand';
import type { Shift } from '@/types/entities';

interface ShiftState {
  activeShift: Shift | null;
  setActiveShift: (shift: Shift | null) => void;
  updateShiftTotals: (updates: Partial<Pick<Shift, 'cashSalesTotal' | 'digitalSalesTotal' | 'totalRevenue' | 'transactionCount' | 'voidCount' | 'voidTotal' | 'discountTotal'>>) => void;
}

export const useShiftStore = create<ShiftState>((set) => ({
  activeShift: null,

  setActiveShift: (shift) => set({ activeShift: shift }),

  updateShiftTotals: (updates) =>
    set((state) => {
      if (!state.activeShift) return state;
      return {
        activeShift: { ...state.activeShift, ...updates },
      };
    }),
}));
