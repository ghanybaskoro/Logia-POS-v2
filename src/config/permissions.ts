// Default permission sets per role — from roles.json / features.json F-008

import { UserRole } from '../types/enums';

export interface PermissionDefinition {
  key: string;
  label: string;
  description: string;
  core: boolean; // Core permissions cannot be removed
}

export const PERMISSION_DEFINITIONS: PermissionDefinition[] = [
  {
    key: 'perm-view-stock',
    label: 'Lihat Stok',
    description: 'Akses halaman stok/inventaris',
    core: false,
  },
  {
    key: 'perm-view-menu',
    label: 'Lihat Menu',
    description: 'Akses halaman manajemen menu',
    core: false,
  },
  {
    key: 'perm-view-recipe',
    label: 'Lihat Resep',
    description: 'Akses halaman resep dari dapur',
    core: false,
  },
  {
    key: 'perm-view-tables',
    label: 'Lihat Meja',
    description: 'Akses peta meja',
    core: false,
  },
  {
    key: 'perm-view-reports',
    label: 'Lihat Laporan',
    description: 'Akses dashboard laporan bisnis',
    core: false,
  },
  {
    key: 'perm-view-transactions',
    label: 'Lihat Transaksi',
    description: 'Akses riwayat transaksi',
    core: false,
  },
  {
    key: 'perm-manage-recipe',
    label: 'Kelola Resep',
    description: 'Buat dan edit resep masakan',
    core: false,
  },
];

export type PermissionKey = (typeof PERMISSION_DEFINITIONS)[number]['key'];

export const DEFAULT_PERMISSIONS: Record<UserRole, Record<string, boolean>> = {
  [UserRole.Owner]: {
    'perm-view-stock': true,
    'perm-view-menu': true,
    'perm-view-recipe': true,
    'perm-view-tables': true,
    'perm-view-reports': true,
    'perm-view-transactions': true,
    'perm-manage-recipe': true,
  },
  [UserRole.WaiterCashier]: {
    'perm-view-stock': false,
    'perm-view-menu': true,
    'perm-view-recipe': false,
    'perm-view-tables': true,
    'perm-view-reports': false,
    'perm-view-transactions': false,
    'perm-manage-recipe': false,
  },
  [UserRole.Chef]: {
    'perm-view-stock': false,
    'perm-view-menu': true,
    'perm-view-recipe': true,
    'perm-view-tables': false,
    'perm-view-reports': false,
    'perm-view-transactions': false,
    'perm-manage-recipe': false,
  },
};

export function getEffectivePermissions(
  role: UserRole,
  overrides: Array<{ permissionKey: string; granted: boolean }>,
): Record<string, boolean> {
  const defaults = { ...DEFAULT_PERMISSIONS[role] };

  for (const override of overrides) {
    if (override.permissionKey in defaults) {
      defaults[override.permissionKey] = override.granted;
    }
  }

  return defaults;
}
