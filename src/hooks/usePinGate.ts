import { useState, useCallback } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { useUiStore } from '@/stores/uiStore';
import { verifyPin } from '@/services/authService';

export function usePinGate() {
  const user = useAuthStore((s) => s.user);
  const { pinGateVerified, setPinGateVerified, lastPosNavTimestamp, setLastPosNavTimestamp } = useUiStore();
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lockedMinutes, setLockedMinutes] = useState<number | null>(null);

  const verify = useCallback(
    async (pin: string): Promise<boolean> => {
      if (!user) return false;
      setVerifying(true);
      setError(null);

      const result = await verifyPin(user.id, pin);
      setVerifying(false);

      if (result.verified) {
        setPinGateVerified(true);
        setLastPosNavTimestamp(Date.now());
        setError(null);
        setLockedMinutes(null);
        return true;
      }

      setError(result.error || 'PIN salah');
      if (result.lockedMinutes) {
        setLockedMinutes(result.lockedMinutes);
      }
      return false;
    },
    [user, setPinGateVerified, setLastPosNavTimestamp],
  );

  const needsVerification = useCallback(
    (fromPath: string, toPath: string): boolean => {
      // POS paths start with /pos
      const isPosPath = (p: string) => p.startsWith('/pos');

      // If navigating within POS, no PIN needed
      if (isPosPath(fromPath) && isPosPath(toPath)) {
        return false;
      }

      // If entering POS from outside POS, PIN is needed
      if (!isPosPath(fromPath) && isPosPath(toPath)) {
        return !pinGateVerified;
      }

      return false;
    },
    [pinGateVerified],
  );

  const resetGate = useCallback(() => {
    setPinGateVerified(false);
    setError(null);
    setLockedMinutes(null);
  }, [setPinGateVerified]);

  return {
    verified: pinGateVerified,
    verifying,
    error,
    lockedMinutes,
    verify,
    needsVerification,
    resetGate,
  };
}
