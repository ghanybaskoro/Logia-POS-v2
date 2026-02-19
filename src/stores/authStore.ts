import { create } from 'zustand';
import type { User } from '@/types/entities';
import { UserRole } from '@/types/enums';

interface AuthState {
  user: User | null;
  token: string | null;
  permissions: string[];
  isAuthenticated: boolean;
  setAuth: (user: User, token: string, permissions: string[]) => void;
  clearAuth: () => void;
  updatePermissions: (permissions: string[]) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: sessionStorage.getItem('auth_token'),
  permissions: JSON.parse(sessionStorage.getItem('auth_permissions') || '[]'),
  isAuthenticated: !!sessionStorage.getItem('auth_token'),

  setAuth: (user, token, permissions) => {
    sessionStorage.setItem('auth_token', token);
    sessionStorage.setItem('auth_user', JSON.stringify(user));
    sessionStorage.setItem('auth_permissions', JSON.stringify(permissions));
    set({ user, token, permissions, isAuthenticated: true });
  },

  clearAuth: () => {
    sessionStorage.removeItem('auth_token');
    sessionStorage.removeItem('auth_user');
    sessionStorage.removeItem('auth_permissions');
    set({ user: null, token: null, permissions: [], isAuthenticated: false });
  },

  updatePermissions: (permissions) => {
    sessionStorage.setItem('auth_permissions', JSON.stringify(permissions));
    set({ permissions });
  },
}));

// Restore user from sessionStorage on module load
const storedUser = sessionStorage.getItem('auth_user');
if (storedUser) {
  try {
    const user = JSON.parse(storedUser) as User;
    const permissions = JSON.parse(sessionStorage.getItem('auth_permissions') || '[]');
    useAuthStore.setState({ user, permissions, isAuthenticated: true });
  } catch {
    sessionStorage.removeItem('auth_user');
    sessionStorage.removeItem('auth_token');
    sessionStorage.removeItem('auth_permissions');
  }
}
