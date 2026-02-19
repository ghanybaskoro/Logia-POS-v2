import React, { useEffect, useMemo, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { useShiftStore } from '@/stores/shiftStore';
import { useUiStore } from '@/stores/uiStore';
import { usePinGate } from '@/hooks/usePinGate';
import { UserRole } from '@/types/enums';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

/**
 * AuthGuard — Protects all routes except /login.
 * Checks for valid token in authStore. Redirects to /login if missing or expired.
 */
export function AuthGuard() {
  const { isAuthenticated, token } = useAuthStore();

  const isValidToken = useMemo(() => {
    if (!token) return false;
    try {
      const payload = JSON.parse(atob(token));
      return !(payload.exp && Date.now() > payload.exp);
    } catch {
      return false;
    }
  }, [token]);

  // Clear invalid auth state via effect (not during render)
  useEffect(() => {
    if (token && !isValidToken) {
      useAuthStore.getState().clearAuth();
    }
  }, [token, isValidToken]);

  if (!isAuthenticated || !token || !isValidToken) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

/**
 * RoleGuard — Checks if current user's role has access to the target route group.
 * Owner has access to all routes.
 */
export function RoleGuard({ allowedRoles }: { allowedRoles: UserRole[] }) {
  const user = useAuthStore((s) => s.user);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Owner has access to everything
  if (user.role === UserRole.Owner) {
    return <Outlet />;
  }

  if (!allowedRoles.includes(user.role as UserRole)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}

/**
 * PinGateGuard — Requires PIN re-verification when entering POS screens
 * from outside the POS context. Not triggered for intra-POS navigation.
 */
export function PinGateGuard() {
  const location = useLocation();
  const { verified, verifying, error, lockedMinutes, verify } = usePinGate();
  const [pin, setPin] = useState('');
  const lastPosNavTimestamp = useUiStore((s) => s.lastPosNavTimestamp);

  // If already verified for this session, pass through
  if (verified) {
    return <Outlet />;
  }

  // Check if we got here from a POS route (intra-POS navigation)
  const fromState = location.state as { from?: string } | undefined;
  const fromPath = fromState?.from || '';
  if (fromPath.startsWith('/pos')) {
    return <Outlet />;
  }

  // If last POS nav was less than 30 seconds ago, skip PIN
  if (lastPosNavTimestamp > 0 && Date.now() - lastPosNavTimestamp < 30_000) {
    return <Outlet />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const success = await verify(pin);
    if (success) {
      setPin('');
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-surface rounded-lg border border-border p-6 shadow-lg">
        <h2 className="text-lg font-semibold text-text-primary text-center mb-4">
          Verifikasi PIN
        </h2>
        <p className="text-sm text-text-secondary text-center mb-6">
          Masukkan PIN Anda untuk mengakses POS
        </p>

        {lockedMinutes ? (
          <div className="text-center">
            <p className="text-error text-sm mb-2">Akun terkunci</p>
            <p className="text-text-secondary text-sm">
              Coba lagi dalam {lockedMinutes} menit
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              type="password"
              placeholder="Masukkan PIN"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              error={error || undefined}
              maxLength={6}
              autoFocus
              className="text-center text-2xl tracking-widest"
            />
            <Button type="submit" className="w-full" loading={verifying} disabled={!pin}>
              Verifikasi
            </Button>
          </form>
        )}

        <button
          onClick={() => window.history.back()}
          className="mt-4 w-full text-sm text-text-secondary hover:text-text-primary text-center transition-colors"
        >
          Kembali
        </button>
      </div>
    </div>
  );
}

/**
 * ShiftGuard — Checks for active shift before allowing payment processing.
 * Redirects to Open Shift page if no active shift.
 */
export function ShiftGuard() {
  const activeShift = useShiftStore((s) => s.activeShift);

  if (!activeShift || activeShift.status !== 'open') {
    return <Navigate to="/pos/shift/open" replace />;
  }

  return <Outlet />;
}
