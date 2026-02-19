import React from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { ClipboardList, LayoutGrid, CreditCard, Home, User } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useShift } from '@/hooks/useShift';
import { useOrderStore } from '@/stores/orderStore';
import { Badge } from '@/components/ui/Badge';

const navItems = [
  { to: '/pos/orders', label: 'Pesanan', icon: ClipboardList },
  { to: '/pos/tables', label: 'Meja', icon: LayoutGrid },
  { to: '/pos/orders/new', label: 'Bayar', icon: CreditCard },
];

export function PosLayout() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { hasActiveShift, activeShift } = useShift();
  const notificationCount = useOrderStore((s) => s.kitchenReadyNotifications.length);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header — 56px */}
      <header className="h-14 bg-surface border-b border-border flex items-center justify-between px-4 flex-shrink-0">
        <div className="flex items-center gap-3">
          {/* Home button to return to dashboard */}
          <button
            onClick={() => navigate('/dashboard')}
            className="p-1.5 text-text-secondary hover:text-primary transition-colors rounded hover:bg-surface-elevated"
            title="Dashboard"
          >
            <Home className="w-5 h-5" />
          </button>

          {/* Shift status */}
          {hasActiveShift ? (
            <Badge variant="success" size="sm">
              Shift Aktif
            </Badge>
          ) : (
            <Badge variant="warning" size="sm">
              Shift Belum Dibuka
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-3">
          {/* Kitchen ready notifications count */}
          {notificationCount > 0 && (
            <Badge variant="info" size="sm">
              {notificationCount} Siap
            </Badge>
          )}

          {/* User */}
          {user && (
            <div className="flex items-center gap-1.5 text-sm text-text-secondary">
              <User className="w-4 h-4" />
              <span className="hidden sm:block">{user.displayName}</span>
            </div>
          )}
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 overflow-y-auto p-4">
        <Outlet />
      </main>

      {/* Bottom tabs */}
      <nav className="h-16 bg-surface border-t border-border flex items-center justify-around flex-shrink-0 safe-area-bottom">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 px-4 py-2 transition-colors ${
                isActive ? 'text-primary' : 'text-text-secondary hover:text-text-primary'
              }`
            }
          >
            <Icon className="w-5 h-5" />
            <span className="text-xs font-medium">{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
