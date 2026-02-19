import { db } from '@/db/database';
import { useAuthStore } from '@/stores/authStore';
import { getEffectivePermissions } from '@/config/permissions';
import { AUTH_TOKEN_EXPIRY_HOURS, PIN_MAX_ATTEMPTS, PIN_LOCKOUT_MINUTES } from '@/config/constants';
import { generateUUID } from '@/utils/uuid';
import { nowISO } from '@/utils/date';
import type { User } from '@/types/entities';
import { UserRole } from '@/types/enums';

async function hashWithSHA256(input: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

function generateLocalToken(userId: string): string {
  const payload = {
    sub: userId,
    iat: Date.now(),
    exp: Date.now() + AUTH_TOKEN_EXPIRY_HOURS * 60 * 60 * 1000,
    jti: generateUUID(),
  };
  return btoa(JSON.stringify(payload));
}

function isTokenExpired(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token));
    return Date.now() > payload.exp;
  } catch {
    return true;
  }
}

// PIN attempt tracking (in-memory)
const pinAttempts: Map<string, { count: number; lockedUntil: number | null }> = new Map();

export async function login(
  username: string,
  password: string,
): Promise<{ success: true; user: User; token: string; permissions: string[] } | { success: false; error: string }> {
  const user = await db.users.where('username').equals(username).first();

  if (!user) {
    return { success: false, error: 'Username atau password salah' };
  }

  if (!user.isActive) {
    return { success: false, error: 'Akun telah dinonaktifkan' };
  }

  const passwordHash = await hashWithSHA256(password);
  if (passwordHash !== user.passwordHash) {
    return { success: false, error: 'Username atau password salah' };
  }

  // Update last login
  await db.users.update(user.id, { lastLoginAt: nowISO() });

  // Get permissions
  const permissionOverrides = await db.userPermissions
    .where('userId')
    .equals(user.id)
    .toArray();

  const effectivePermissions = getEffectivePermissions(
    user.role,
    permissionOverrides.map((p) => ({ permissionKey: p.permissionKey, granted: p.granted })),
  );

  const grantedKeys = Object.entries(effectivePermissions)
    .filter(([, granted]) => granted)
    .map(([key]) => key);

  const token = generateLocalToken(user.id);

  // Set auth state
  useAuthStore.getState().setAuth(user, token, grantedKeys);

  return { success: true, user, token, permissions: grantedKeys };
}

export function logout(): void {
  useAuthStore.getState().clearAuth();
}

export function checkAuthToken(): boolean {
  const token = useAuthStore.getState().token;
  if (!token) return false;
  if (isTokenExpired(token)) {
    logout();
    return false;
  }
  return true;
}

export async function verifyPin(
  userId: string,
  pin: string,
): Promise<{ verified: boolean; error?: string; lockedMinutes?: number }> {
  // Check lockout
  const attempts = pinAttempts.get(userId) || { count: 0, lockedUntil: null };

  if (attempts.lockedUntil && Date.now() < attempts.lockedUntil) {
    const remainingMs = attempts.lockedUntil - Date.now();
    const remainingMin = Math.ceil(remainingMs / 60000);
    return {
      verified: false,
      error: `PIN terkunci. Coba lagi dalam ${remainingMin} menit.`,
      lockedMinutes: remainingMin,
    };
  }

  // Reset if lock expired
  if (attempts.lockedUntil && Date.now() >= attempts.lockedUntil) {
    pinAttempts.set(userId, { count: 0, lockedUntil: null });
  }

  const user = await db.users.get(userId);
  if (!user || !user.pin) {
    return { verified: false, error: 'PIN belum diatur' };
  }

  const pinHash = await hashWithSHA256(pin);
  if (pinHash !== user.pin) {
    const current = pinAttempts.get(userId) || { count: 0, lockedUntil: null };
    const newCount = current.count + 1;

    if (newCount >= PIN_MAX_ATTEMPTS) {
      pinAttempts.set(userId, {
        count: newCount,
        lockedUntil: Date.now() + PIN_LOCKOUT_MINUTES * 60 * 1000,
      });
      return {
        verified: false,
        error: `PIN salah ${PIN_MAX_ATTEMPTS}x. Terkunci selama ${PIN_LOCKOUT_MINUTES} menit.`,
        lockedMinutes: PIN_LOCKOUT_MINUTES,
      };
    }

    pinAttempts.set(userId, { count: newCount, lockedUntil: null });
    return {
      verified: false,
      error: `PIN salah. Sisa percobaan: ${PIN_MAX_ATTEMPTS - newCount}`,
    };
  }

  // Success — reset attempts
  pinAttempts.set(userId, { count: 0, lockedUntil: null });
  return { verified: true };
}

export async function hashPassword(password: string): Promise<string> {
  return hashWithSHA256(password);
}

export async function hashPin(pin: string): Promise<string> {
  return hashWithSHA256(pin);
}
