/**
 * Auth Service — Phase B real implementation tests
 * Source: F-009 (Multi-role Authentication), F-015 (PIN verification)
 * Entities: User, UserPermission
 * Endpoints: EP-001 (login), EP-002 (verify-pin)
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as authService from '@/services/authService';
import { UserRole } from '@/types/enums';

// Mock db module
vi.mock('@/db/database', () => {
  const mockWhere = vi.fn();
  const mockEquals = vi.fn();
  const mockFirst = vi.fn();
  const mockToArray = vi.fn();
  const mockUpdate = vi.fn();
  const mockGet = vi.fn();

  return {
    db: {
      users: {
        where: mockWhere.mockReturnValue({
          equals: mockEquals.mockReturnValue({
            first: mockFirst,
            toArray: mockToArray,
          }),
        }),
        update: mockUpdate,
        get: mockGet,
      },
      userPermissions: {
        where: vi.fn().mockReturnValue({
          equals: vi.fn().mockReturnValue({
            toArray: vi.fn().mockResolvedValue([]),
          }),
        }),
      },
    },
  };
});

// Mock stores
vi.mock('@/stores/authStore', () => ({
  useAuthStore: {
    getState: vi.fn().mockReturnValue({
      setAuth: vi.fn(),
      clearAuth: vi.fn(),
      token: null,
      user: null,
    }),
  },
}));

// Mock permissions
vi.mock('@/config/permissions', () => ({
  getEffectivePermissions: vi.fn().mockReturnValue({
    'perm-view-stock': true,
    'perm-view-menu': true,
    'perm-view-recipe': true,
    'perm-view-tables': true,
    'perm-view-reports': true,
    'perm-view-transactions': true,
    'perm-manage-recipe': true,
  }),
}));

import { db } from '@/db/database';
import { useAuthStore } from '@/stores/authStore';

// Helper to create a sha256 hash matching the authService implementation
async function sha256(input: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

describe('authService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset mock chain
    const mockEquals = vi.fn();
    const mockFirst = vi.fn();
    vi.mocked(db.users.where).mockReturnValue({
      equals: mockEquals.mockReturnValue({
        first: mockFirst,
      }),
    } as any);
  });

  describe('login', () => {
    // F-009 AC: Users can log in with username and password
    it('should authenticate user with valid username and password', async () => {
      const passwordHash = await sha256('admin123');
      const mockUser = {
        id: 'u1',
        username: 'admin',
        displayName: 'Owner',
        role: UserRole.Owner,
        isActive: true,
        passwordHash,
        pin: null,
        lastLoginAt: null,
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
      };

      const mockFirst = vi.fn().mockResolvedValue(mockUser);
      vi.mocked(db.users.where).mockReturnValue({
        equals: vi.fn().mockReturnValue({ first: mockFirst }),
      } as any);
      vi.mocked(db.users.update).mockResolvedValue(1);

      const result = await authService.login('admin', 'admin123');
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.user.username).toBe('admin');
        expect(result.user.role).toBe(UserRole.Owner);
        expect(result.token).toBeDefined();
        expect(result.permissions).toBeDefined();
      }
    });

    // F-009 BR: Each user must have a unique username
    it('should reject login with incorrect credentials', async () => {
      const mockFirst = vi.fn().mockResolvedValue(null);
      vi.mocked(db.users.where).mockReturnValue({
        equals: vi.fn().mockReturnValue({ first: mockFirst }),
      } as any);

      const result = await authService.login('admin', 'wrong');
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toContain('salah');
      }
    });

    // EP-001: 403 for deactivated accounts
    it('should reject login for deactivated accounts', async () => {
      const passwordHash = await sha256('pass123');
      const mockUser = {
        id: 'u2',
        username: 'deactivated',
        displayName: 'Inactive User',
        role: UserRole.WaiterCashier,
        isActive: false,
        passwordHash,
      };

      const mockFirst = vi.fn().mockResolvedValue(mockUser);
      vi.mocked(db.users.where).mockReturnValue({
        equals: vi.fn().mockReturnValue({ first: mockFirst }),
      } as any);

      const result = await authService.login('deactivated', 'pass123');
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toContain('dinonaktifkan');
      }
    });

    // F-009 AC: All users are routed to Main Dashboard Hub after login (role is returned)
    it('should return user role in login response for routing', async () => {
      const passwordHash = await sha256('pass');
      const mockUser = {
        id: 'u3',
        username: 'kasir1',
        displayName: 'Kasir',
        role: UserRole.WaiterCashier,
        isActive: true,
        passwordHash,
      };

      const mockFirst = vi.fn().mockResolvedValue(mockUser);
      vi.mocked(db.users.where).mockReturnValue({
        equals: vi.fn().mockReturnValue({ first: mockFirst }),
      } as any);
      vi.mocked(db.users.update).mockResolvedValue(1);

      const result = await authService.login('kasir1', 'pass');
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.user.role).toBe(UserRole.WaiterCashier);
      }
    });

    // F-009 AC: Permissions are returned for role-based UI
    it('should return permissions array for role-based menu rendering', async () => {
      const passwordHash = await sha256('pass');
      const mockUser = {
        id: 'u3',
        username: 'kasir1',
        displayName: 'Kasir',
        role: UserRole.WaiterCashier,
        isActive: true,
        passwordHash,
      };

      const mockFirst = vi.fn().mockResolvedValue(mockUser);
      vi.mocked(db.users.where).mockReturnValue({
        equals: vi.fn().mockReturnValue({ first: mockFirst }),
      } as any);
      vi.mocked(db.users.update).mockResolvedValue(1);

      const result = await authService.login('kasir1', 'pass');
      expect(result.success).toBe(true);
      if (result.success) {
        expect(Array.isArray(result.permissions)).toBe(true);
        expect(result.permissions.length).toBeGreaterThan(0);
      }
    });

    // Wrong password (valid user)
    it('should reject login with wrong password for valid user', async () => {
      const passwordHash = await sha256('correctpass');
      const mockUser = {
        id: 'u1',
        username: 'admin',
        displayName: 'Owner',
        role: UserRole.Owner,
        isActive: true,
        passwordHash,
      };

      const mockFirst = vi.fn().mockResolvedValue(mockUser);
      vi.mocked(db.users.where).mockReturnValue({
        equals: vi.fn().mockReturnValue({ first: mockFirst }),
      } as any);

      const result = await authService.login('admin', 'wrongpass');
      expect(result.success).toBe(false);
    });
  });

  describe('logout', () => {
    it('should clear auth store on logout', () => {
      const clearAuth = vi.fn();
      vi.mocked(useAuthStore.getState).mockReturnValue({
        clearAuth,
        setAuth: vi.fn(),
        token: 'some-token',
        user: null,
        permissions: [],
        isAuthenticated: true,
        updatePermissions: vi.fn(),
      } as any);

      authService.logout();
      expect(clearAuth).toHaveBeenCalled();
    });
  });

  describe('checkAuthToken', () => {
    it('should return false when no token', () => {
      vi.mocked(useAuthStore.getState).mockReturnValue({
        token: null,
        user: null,
        permissions: [],
        isAuthenticated: false,
        setAuth: vi.fn(),
        clearAuth: vi.fn(),
        updatePermissions: vi.fn(),
      } as any);

      expect(authService.checkAuthToken()).toBe(false);
    });

    it('should return true for valid non-expired token', () => {
      // Create a valid base64 token with future expiry
      const payload = {
        sub: 'u1',
        iat: Date.now(),
        exp: Date.now() + 12 * 60 * 60 * 1000, // 12 hours from now
        jti: 'test-jti',
      };
      const token = btoa(JSON.stringify(payload));

      vi.mocked(useAuthStore.getState).mockReturnValue({
        token,
        user: null,
        permissions: [],
        isAuthenticated: true,
        setAuth: vi.fn(),
        clearAuth: vi.fn(),
        updatePermissions: vi.fn(),
      } as any);

      expect(authService.checkAuthToken()).toBe(true);
    });

    it('should return false and clear auth for expired token', () => {
      const clearAuth = vi.fn();
      const payload = {
        sub: 'u1',
        iat: Date.now() - 24 * 60 * 60 * 1000,
        exp: Date.now() - 1000, // expired
        jti: 'test-jti',
      };
      const token = btoa(JSON.stringify(payload));

      vi.mocked(useAuthStore.getState).mockReturnValue({
        token,
        user: null,
        permissions: [],
        isAuthenticated: true,
        setAuth: vi.fn(),
        clearAuth,
        updatePermissions: vi.fn(),
      } as any);

      expect(authService.checkAuthToken()).toBe(false);
      expect(clearAuth).toHaveBeenCalled();
    });
  });

  describe('verifyPin', () => {
    // F-015 AC: Cashier must enter correct PIN before accessing shift opening
    it('should verify correct PIN successfully', async () => {
      const pinHash = await sha256('1234');
      const mockUser = { id: 'u1', pin: pinHash };

      vi.mocked(db.users.get).mockResolvedValue(mockUser as any);

      const result = await authService.verifyPin('u1', '1234');
      expect(result.verified).toBe(true);
    });

    // EP-002: 401 for invalid PIN
    it('should reject incorrect PIN', async () => {
      const pinHash = await sha256('1234');
      const mockUser = { id: 'u1', pin: pinHash };

      vi.mocked(db.users.get).mockResolvedValue(mockUser as any);

      const result = await authService.verifyPin('u1', '0000');
      expect(result.verified).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should return error when PIN not set', async () => {
      const mockUser = { id: 'u1', pin: null };
      vi.mocked(db.users.get).mockResolvedValue(mockUser as any);

      const result = await authService.verifyPin('u1', '1234');
      expect(result.verified).toBe(false);
      expect(result.error).toContain('belum diatur');
    });
  });

  describe('hashPassword / hashPin', () => {
    it('should hash password deterministically', async () => {
      const hash1 = await authService.hashPassword('test');
      const hash2 = await authService.hashPassword('test');
      expect(hash1).toBe(hash2);
    });

    it('should produce different hashes for different inputs', async () => {
      const hash1 = await authService.hashPassword('pass1');
      const hash2 = await authService.hashPassword('pass2');
      expect(hash1).not.toBe(hash2);
    });
  });
});
