import React from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { ListOrdered, BookOpen, Home, User } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useKitchenQueue } from '@/db/hooks';
import { Badge } from '@/components/ui/Badge';

const navItems = [
  { to: '/kitchen/queue', label: 'Antrian', icon: ListOrdered },
  { to: '/kitchen/recipe', label: 'Resep', icon: BookOpen },
];

export function KitchenLayout() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const kitchenOrders = useKitchenQueue();
  const pendingCount = kitchenOrders?.length ?? 0;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header — 48px, compact for kitchen */}
      <header className="h-12 bg-surface border-b border-border flex items-center justify-between px-4 flex-shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/dashboard')}
            className="p-1 text-text-secondary hover:text-primary transition-colors rounded hover:bg-surface-elevated"
            title="Dashboard"
          >
            <Home className="w-4 h-4" />
          </button>

          {/* Order count badge */}
          {pendingCount > 0 && (
            <Badge variant="warning" size="sm">
              {pendingCount} Pesanan
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-3">
          {/* Nav tabs — inline for kitchen */}
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-1.5 px-3 py-1 rounded text-sm transition-colors ${
                  isActive ? 'bg-primary/15 text-primary' : 'text-text-secondary hover:text-text-primary'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </NavLink>
          ))}

          {/* User */}
          {user && (
            <div className="flex items-center gap-1 text-sm text-text-secondary">
              <User className="w-4 h-4" />
              <span className="hidden sm:block">{user.displayName}</span>
            </div>
          )}
        </div>
      </header>

      {/* Content — fullscreen, compact padding */}
      <main className="flex-1 overflow-y-auto p-2 sm:p-4">
        <Outlet />
      </main>
    </div>
  );
}
