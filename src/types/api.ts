// API request/response types for sync server

import type {
  User,
  UserPermission,
  Category,
  MenuItem,
  Recipe,
  RecipeIngredient,
  RecipeStep,
  InventoryItem,
  StockMovement,
  Table,
  Order,
  OrderItem,
  Shift,
  Transaction,
  VoidRecord,
  Discount,
  Settings,
  PaymentMethodConfig,
} from './entities';

// Auth
export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: Pick<User, 'id' | 'username' | 'displayName' | 'role' | 'isActive'> & {
    permissions: string[];
  };
}

export interface VerifyPinRequest {
  pin: string;
}

export interface VerifyPinResponse {
  verified: boolean;
}

// Sync
export type SyncableEntity =
  | User
  | UserPermission
  | Category
  | MenuItem
  | Recipe
  | RecipeIngredient
  | RecipeStep
  | InventoryItem
  | StockMovement
  | Table
  | Order
  | OrderItem
  | Shift
  | Transaction
  | VoidRecord
  | Discount
  | Settings
  | PaymentMethodConfig;

export type SyncEntityName =
  | 'users'
  | 'user_permissions'
  | 'categories'
  | 'menu_items'
  | 'recipes'
  | 'recipe_ingredients'
  | 'recipe_steps'
  | 'inventory_items'
  | 'stock_movements'
  | 'tables'
  | 'orders'
  | 'order_items'
  | 'shifts'
  | 'transactions'
  | 'void_records'
  | 'discounts'
  | 'settings'
  | 'payment_method_configs';

export interface SyncPushRequest {
  deviceId: string;
  changes: SyncChangeSet[];
}

export interface SyncChangeSet {
  entity: SyncEntityName;
  records: SyncRecord[];
}

export interface SyncRecord {
  id: string;
  data: Record<string, unknown>;
  updatedAt: string;
  deleted: boolean;
}

export interface SyncPushResponse {
  accepted: number;
  conflicts: SyncConflict[];
}

export interface SyncConflict {
  entity: SyncEntityName;
  id: string;
  serverVersion: Record<string, unknown>;
  clientVersion: Record<string, unknown>;
}

export interface SyncPullRequest {
  deviceId: string;
  lastSyncAt: string | null;
}

export interface SyncPullResponse {
  changes: SyncChangeSet[];
  syncedAt: string;
}

// Generic API response envelope
export interface ApiResponse<T> {
  data: T;
  error: null;
}

export interface ApiErrorResponse {
  data: null;
  error: {
    code: string;
    message: string;
  };
}
