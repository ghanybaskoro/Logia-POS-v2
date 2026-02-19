import React from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { LogOut, Wifi, WifiOff } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useShift } from '@/hooks/useShift';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { APP_NAME } from '@/config/constants';
import { Badge } from '@/components/ui/Badge';

export function DashboardLayout() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { hasActiveShift, activeShift } = useShift();
  const isOnline = useOnlineStatus();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header — 64px */}
      <header className="h-16 bg-surface border-b border-border flex items-center justify-between px-4 sm:px-6 flex-shrink-0">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-bold text-primary">{APP_NAME}</h1>
        </div>

        <div className="flex items-center gap-3">
          {/* Shift Status */}
          {hasActiveShift && activeShift && (
            <Badge variant="success" size="sm">
              Shift Aktif
            </Badge>
          )}

          {/* Online/Offline */}
          <span className="text-text-secondary">
            {isOnline ? <Wifi className="w-4 h-4 text-success" /> : <WifiOff className="w-4 h-4 text-warning" />}
          </span>

          {/* User profile */}
          {user && (
            <span className="text-sm text-text-secondary hidden sm:block">
              {user.displayName}
            </span>
          )}

          {/* Logout */}
          <button
            onClick={handleLogout}
            className="p-2 text-text-secondary hover:text-error transition-colors rounded hover:bg-surface-elevated"
            title="Logout"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 flex items-start justify-center p-4 sm:p-6 overflow-y-auto">
        <div className="w-full max-w-[800px]">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
