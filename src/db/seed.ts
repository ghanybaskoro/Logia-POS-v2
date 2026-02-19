import { db } from './database';
import { generateUUID } from '../utils/uuid';
import {
  UserRole,
  TableStatus,
  ShiftStatus,
  PaymentMethodType,
} from '../types/enums';
import type {
  User,
  Settings,
  Table,
  PaymentMethodConfig,
  UserPermission,
} from '../types/entities';

const DEFAULT_OWNER_ID = '00000000-0000-4000-a000-000000000001';
const DEFAULT_SETTINGS_ID = '00000000-0000-4000-a000-000000000002';

async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function hashPin(pin: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(pin);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function seedDatabase(): Promise<void> {
  const existingSettings = await db.settings.count();
  if (existingSettings > 0) {
    return; // Already seeded
  }

  const now = new Date().toISOString();
  const passwordHash = await hashPassword('admin123');
  const pinHash = await hashPin('1234');

  // 1. Seed default owner account
  const owner: User = {
    id: DEFAULT_OWNER_ID,
    username: 'admin',
    passwordHash,
    role: UserRole.Owner,
    displayName: 'Owner',
    pin: pinHash,
    isActive: true,
    lastLoginAt: null,
    createdAt: now,
    updatedAt: now,
  };

  // 2. Seed default settings (PPN 11%)
  const settings: Settings = {
    id: DEFAULT_SETTINGS_ID,
    ppnEnabled: true,
    ppnRate: 11,
    restaurantName: 'Restoran UMKM',
    restaurantAddress: null,
    receiptFooter: 'Terima kasih atas kunjungan Anda!',
    restaurantLogoUrl: null,
    showPpnOnReceipt: true,
    updatedAt: now,
  };

  // 3. Seed 10 tables
  const tables: Table[] = Array.from({ length: 10 }, (_, i) => ({
    id: generateUUID(),
    number: i + 1,
    name: `Meja ${i + 1}`,
    capacity: 4,
    status: TableStatus.Available,
    activeOrderId: null,
    createdAt: now,
    updatedAt: now,
  }));

  // 4. Seed default payment method configs
  const paymentMethods: PaymentMethodConfig[] = [
    {
      id: generateUUID(),
      methodType: PaymentMethodType.Tunai,
      providerName: 'Tunai',
      isEnabled: true,
      qrImageUrl: null,
      bankName: null,
      bankAccountNumber: null,
      bankAccountHolder: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: generateUUID(),
      methodType: PaymentMethodType.Qris,
      providerName: 'QRIS',
      isEnabled: false,
      qrImageUrl: null,
      bankName: null,
      bankAccountNumber: null,
      bankAccountHolder: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: generateUUID(),
      methodType: PaymentMethodType.Ewallet,
      providerName: 'GoPay',
      isEnabled: false,
      qrImageUrl: null,
      bankName: null,
      bankAccountNumber: null,
      bankAccountHolder: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: generateUUID(),
      methodType: PaymentMethodType.Ewallet,
      providerName: 'OVO',
      isEnabled: false,
      qrImageUrl: null,
      bankName: null,
      bankAccountNumber: null,
      bankAccountHolder: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: generateUUID(),
      methodType: PaymentMethodType.Ewallet,
      providerName: 'Dana',
      isEnabled: false,
      qrImageUrl: null,
      bankName: null,
      bankAccountNumber: null,
      bankAccountHolder: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: generateUUID(),
      methodType: PaymentMethodType.Ewallet,
      providerName: 'ShopeePay',
      isEnabled: false,
      qrImageUrl: null,
      bankName: null,
      bankAccountNumber: null,
      bankAccountHolder: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: generateUUID(),
      methodType: PaymentMethodType.TransferBank,
      providerName: 'Transfer BCA',
      isEnabled: false,
      qrImageUrl: null,
      bankName: 'BCA',
      bankAccountNumber: null,
      bankAccountHolder: null,
      createdAt: now,
      updatedAt: now,
    },
  ];

  // 5. Seed default permissions for waiter-cashier and chef roles
  const defaultPermissions: UserPermission[] = [
    // Waiter-cashier defaults
    {
      id: generateUUID(),
      userId: DEFAULT_OWNER_ID,
      permissionKey: 'perm-view-stock',
      granted: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: generateUUID(),
      userId: DEFAULT_OWNER_ID,
      permissionKey: 'perm-view-menu',
      granted: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: generateUUID(),
      userId: DEFAULT_OWNER_ID,
      permissionKey: 'perm-view-recipe',
      granted: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: generateUUID(),
      userId: DEFAULT_OWNER_ID,
      permissionKey: 'perm-view-tables',
      granted: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: generateUUID(),
      userId: DEFAULT_OWNER_ID,
      permissionKey: 'perm-view-reports',
      granted: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: generateUUID(),
      userId: DEFAULT_OWNER_ID,
      permissionKey: 'perm-view-transactions',
      granted: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: generateUUID(),
      userId: DEFAULT_OWNER_ID,
      permissionKey: 'perm-manage-recipe',
      granted: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  // Execute all seeds in a single transaction
  await db.transaction(
    'rw',
    [db.users, db.settings, db.diningTables, db.paymentMethodConfigs, db.userPermissions],
    async () => {
      await db.users.add(owner);
      await db.settings.add(settings);
      await db.diningTables.bulkAdd(tables);
      await db.paymentMethodConfigs.bulkAdd(paymentMethods);
      await db.userPermissions.bulkAdd(defaultPermissions);
    },
  );
}
