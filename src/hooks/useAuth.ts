import { useCallback } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { login as loginService, logout as logoutService, checkAuthToken } from '@/services/authService';
import type { User } from '@/types/entities';
import { UserRole } from '@/types/enums';

export function useAuth() {
  const { user, token, permissions, isAuthenticated } = useAuthStore();

  const login = useCallback(async (username: string, password: string) => {
    return loginService(username, password);
  }, []);

  const logout = useCallback(() => {
    logoutService();
  }, []);

  const isValid = useCallback(() => {
    return checkAuthToken();
  }, []);

  const hasRole = useCallback(
    (role: UserRole) => {
      if (!user) return false;
      if (user.role === UserRole.Owner) return true;
      return user.role === role;
    },
    [user],
  );

  return {
    user,
    token,
    permissions,
    isAuthenticated,
    login,
    logout,
    isValid,
    hasRole,
  };
}
