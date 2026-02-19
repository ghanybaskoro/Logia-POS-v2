import React from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart2,
  Utensils,
  BookOpen,
  Package,
  Receipt,
  Users,
  Settings,
  Home,
  Menu,
  X,
  User,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useUiStore } from '@/stores/uiStore';
import { useLowStockItems } from '@/db/hooks';
import { Badge } from '@/components/ui/Badge';

const navItems = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: BarChart2 },
  { to: '/admin/menu', label: 'Menu', icon: Utensils },
  { to: '/admin/recipes', label: 'Resep', icon: BookOpen },
  { to: '/admin/inventory', label: 'Stok', icon: Package },
  { to: '/admin/transactions', label: 'Transaksi', icon: Receipt },
  { to: '/admin/users', label: 'Pengguna', icon: Users },
  { to: '/admin/settings', label: 'Pengaturan', icon: Settings },
];

export function AdminLayout() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { sidebarOpen, toggleSidebar, setSidebarOpen } = useUiStore();
  const lowStockItems = useLowStockItems();
  const lowStockCount = lowStockItems?.length ?? 0;

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar overlay for mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar — 250px, collapsible */}
      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-50
          w-[250px] bg-surface border-r border-border
          flex flex-col transition-transform duration-200
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0 lg:w-16'}
        `}
      >
        {/* Sidebar header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-border flex-shrink-0">
          {sidebarOpen && (
            <button
              onClick={() => navigate('/dashboard')}
              className="flex items-center gap-2 text-primary hover:opacity-80 transition-opacity"
            >
              <Home className="w-5 h-5" />
              <span className="font-semibold text-sm">Dashboard</span>
            </button>
          )}
          <button
            onClick={toggleSidebar}
            className="p-1.5 text-text-secondary hover:text-text-primary transition-colors rounded hover:bg-surface-elevated lg:block hidden"
          >
            {sidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>

        {/* Nav items */}
        <nav className="flex-1 py-2 overflow-y-auto">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => {
                // Close sidebar on mobile after nav
                if (window.innerWidth < 1024) setSidebarOpen(false);
              }}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-2.5 mx-2 rounded transition-colors ${
                  isActive
                    ? 'bg-primary/15 text-primary'
                    : 'text-text-secondary hover:bg-surface-elevated hover:text-text-primary'
                }`
              }
            >
              <Icon className="w-5 h-5 flex-shrink-0" />
              {sidebarOpen && <span className="text-sm font-medium">{label}</span>}
              {/* Low stock badge on inventory */}
              {to === '/admin/inventory' && lowStockCount > 0 && sidebarOpen && (
                <Badge variant="error" size="sm" className="ml-auto">
                  {lowStockCount}
                </Badge>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Sidebar footer */}
        {sidebarOpen && user && (
          <div className="border-t border-border p-4 flex items-center gap-2 flex-shrink-0">
            <User className="w-4 h-4 text-text-secondary" />
            <span className="text-sm text-text-secondary truncate">{user.displayName}</span>
          </div>
        )}
      </aside>

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top header — 64px */}
        <header className="h-16 bg-surface border-b border-border flex items-center justify-between px-4 sm:px-6 flex-shrink-0">
          <div className="flex items-center gap-3">
            {/* Mobile menu toggle */}
            <button
              onClick={toggleSidebar}
              className="p-1.5 text-text-secondary hover:text-text-primary transition-colors rounded hover:bg-surface-elevated lg:hidden"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center gap-3">
            {/* Low stock notification */}
            {lowStockCount > 0 && (
              <button
                onClick={() => navigate('/admin/inventory')}
                className="flex items-center gap-1.5 text-sm"
              >
                <Badge variant="error" size="sm">
                  {lowStockCount} Stok Rendah
                </Badge>
              </button>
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

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="max-w-[1200px] mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
