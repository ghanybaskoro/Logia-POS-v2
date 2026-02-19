import { useEffect } from 'react';
import { useShiftStore } from '@/stores/shiftStore';
import { useAuthStore } from '@/stores/authStore';
import { useActiveShift } from '@/db/hooks';
import type { Shift } from '@/types/entities';

export function useShift() {
  const user = useAuthStore((s) => s.user);
  const { activeShift, setActiveShift } = useShiftStore();

  // Sync active shift from IndexedDB to Zustand
  const dbShift = useActiveShift(user?.id);

  useEffect(() => {
    if (dbShift !== undefined) {
      setActiveShift(dbShift ?? null);
    }
  }, [dbShift, setActiveShift]);

  const hasActiveShift = activeShift !== null && activeShift.status === 'open';

  return {
    activeShift,
    hasActiveShift,
    setActiveShift,
  };
}
