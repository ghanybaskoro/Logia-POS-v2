import { useCallback } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { UserRole } from '@/types/enums';

export function usePermissions() {
  const { user, permissions } = useAuthStore();

  const hasPermission = useCallback(
    (key: string): boolean => {
      if (!user) return false;
      // Owner has all permissions
      if (user.role === UserRole.Owner) return true;
      return permissions.includes(key);
    },
    [user, permissions],
  );

  const canAccessScreen = useCallback(
    (screenId: string): boolean => {
      if (!user) return false;
      if (user.role === UserRole.Owner) return true;

      // Map screen IDs to required permissions
      const screenPermissions: Record<string, string | null> = {
        'S-001': null, // Login — always accessible
        'S-016': null, // Dashboard Hub — always accessible
        'S-002': null, // Order List — waiter core
        'S-003': null, // Create Order — waiter core
        'S-004': null, // Payment — waiter core
        'S-005': 'perm-view-tables',
        'S-006': null, // Kitchen Queue — chef core
        'S-007': 'perm-view-recipe',
        'S-008': 'perm-view-reports',
        'S-009': 'perm-view-menu',
        'S-010': 'perm-view-recipe',
        'S-011': 'perm-view-stock',
        'S-012': 'perm-view-transactions',
        'S-013': null, // Owner only — handled by RoleGuard
        'S-014': null, // Open Shift — waiter core
        'S-015': null, // Close Shift — waiter core
        'S-017': null, // Settings — owner only
      };

      const requiredPerm = screenPermissions[screenId];
      if (requiredPerm === null) return true;
      if (requiredPerm === undefined) return false;
      return hasPermission(requiredPerm);
    },
    [user, hasPermission],
  );

  return { hasPermission, canAccessScreen };
}
