import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Banknote,
  ShoppingCart,
  Lock,
  Utensils,
  Package,
  LayoutGrid,
  Flame,
  BookOpen,
  BarChart2,
  Receipt,
  Users,
  Settings,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useShift } from '@/hooks/useShift';
import { usePermissions } from '@/hooks/usePermissions';
import { UserRole } from '@/types/enums';
import { formatDate } from '@/utils/date';
import { Badge } from '@/components/ui/Badge';

interface MenuCard {
  label: string;
  description: string;
  icon: React.ElementType;
  target: string;
  condition?: () => boolean;
  highlight?: boolean;
}

const iconMap: Record<string, React.ElementType> = {
  banknote: Banknote,
  'shopping-cart': ShoppingCart,
  lock: Lock,
  utensils: Utensils,
  package: Package,
  grid: LayoutGrid,
  flame: Flame,
  'book-open': BookOpen,
  'bar-chart-2': BarChart2,
  receipt: Receipt,
  users: Users,
  settings: Settings,
};

export default function DashboardHubPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { hasActiveShift } = useShift();
  const { hasPermission } = usePermissions();

  if (!user) return null;

  const menuCards = getMenuCards(user.role as UserRole, hasActiveShift, hasPermission);

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-text-primary">
          Halo, {user.displayName}!
        </h1>
        <p className="text-text-secondary text-sm">
          {formatDate(new Date().toISOString())}
        </p>
        {hasActiveShift && (
          <Badge variant="success" size="sm">Shift Aktif</Badge>
        )}
      </div>

      {/* Menu Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {menuCards.map((card) => {
          const Icon = card.icon;
          const disabled = card.condition ? !card.condition() : false;

          return (
            <button
              key={card.target}
              onClick={() => !disabled && navigate(card.target)}
              disabled={disabled}
              className={`
                flex flex-col items-center gap-2 p-4 rounded-lg border text-center transition-all
                ${disabled
                  ? 'bg-surface border-border opacity-50 cursor-not-allowed'
                  : card.highlight
                    ? 'bg-primary/10 border-primary hover:bg-primary/15 cursor-pointer'
                    : 'bg-surface border-border hover:border-primary/50 hover:shadow-md cursor-pointer'
                }
              `}
            >
              <Icon className={`w-8 h-8 ${disabled ? 'text-text-secondary' : 'text-primary'}`} />
              <span className="text-sm font-medium text-text-primary">{card.label}</span>
              <span className="text-xs text-text-secondary line-clamp-2">{card.description}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function getMenuCards(
  role: UserRole,
  hasActiveShift: boolean,
  hasPermission: (key: string) => boolean,
): MenuCard[] {
  if (role === UserRole.WaiterCashier) {
    return [
      {
        label: 'Buka Kasir',
        description: 'Mulai shift dengan input modal awal',
        icon: Banknote,
        target: '/pos/shift/open',
        condition: () => !hasActiveShift,
        highlight: !hasActiveShift,
      },
      {
        label: 'POS Kasir',
        description: 'Kelola pesanan dan pembayaran',
        icon: ShoppingCart,
        target: '/pos/orders',
      },
      {
        label: 'Tutup Kasir',
        description: 'Rekonsiliasi dan tutup shift',
        icon: Lock,
        target: '/pos/shift/close',
        condition: () => hasActiveShift,
      },
      {
        label: 'Atur Menu',
        description: 'Cek dan update ketersediaan menu',
        icon: Utensils,
        target: '/admin/menu',
        condition: () => hasPermission('perm-view-menu'),
      },
      {
        label: 'Cek Stok',
        description: 'Periksa stok inventori',
        icon: Package,
        target: '/admin/inventory',
        condition: () => hasPermission('perm-view-stock'),
      },
      {
        label: 'Peta Meja',
        description: 'Lihat status meja',
        icon: LayoutGrid,
        target: '/pos/tables',
      },
    ];
  }

  if (role === UserRole.Chef) {
    return [
      {
        label: 'Dapur',
        description: 'Lihat antrian pesanan dapur',
        icon: Flame,
        target: '/kitchen/queue',
        highlight: true,
      },
      {
        label: 'Resep Masakan',
        description: 'Panduan resep masakan',
        icon: BookOpen,
        target: '/kitchen/recipe',
      },
      {
        label: 'Cek Stok',
        description: 'Periksa stok bahan',
        icon: Package,
        target: '/admin/inventory',
        condition: () => hasPermission('perm-view-stock'),
      },
    ];
  }

  // Owner
  return [
    {
      label: 'Dashboard Bisnis',
      description: 'Laporan penjualan dan performa',
      icon: BarChart2,
      target: '/admin/dashboard',
    },
    {
      label: 'Buka Kasir',
      description: 'Mulai shift kasir',
      icon: Banknote,
      target: '/pos/shift/open',
    },
    {
      label: 'POS Kasir',
      description: 'Operasional pesanan',
      icon: ShoppingCart,
      target: '/pos/orders',
    },
    {
      label: 'Dapur',
      description: 'Monitor antrian dapur',
      icon: Flame,
      target: '/kitchen/queue',
    },
    {
      label: 'Kelola Menu',
      description: 'Tambah/edit menu',
      icon: Utensils,
      target: '/admin/menu',
    },
    {
      label: 'Kelola Resep',
      description: 'Buat dan edit resep',
      icon: BookOpen,
      target: '/admin/recipes',
    },
    {
      label: 'Kelola Stok',
      description: 'Inventori dan restock',
      icon: Package,
      target: '/admin/inventory',
    },
    {
      label: 'Riwayat Transaksi',
      description: 'Semua transaksi',
      icon: Receipt,
      target: '/admin/transactions',
    },
    {
      label: 'Kelola Pengguna',
      description: 'User dan hak akses',
      icon: Users,
      target: '/admin/users',
    },
    {
      label: 'Pengaturan POS',
      description: 'PPN, info restoran, struk',
      icon: Settings,
      target: '/admin/settings',
    },
  ];
}
