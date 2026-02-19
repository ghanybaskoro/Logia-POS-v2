import Dexie, { type Table } from 'dexie';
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
  Table as TableEntity,
  Order,
  OrderItem,
  Shift,
  Transaction,
  VoidRecord,
  Discount,
  Settings,
  PaymentMethodConfig,
} from '../types/entities';

export class LogiaPosDatabase extends Dexie {
  users!: Table<User, string>;
  userPermissions!: Table<UserPermission, string>;
  categories!: Table<Category, string>;
  menuItems!: Table<MenuItem, string>;
  recipes!: Table<Recipe, string>;
  recipeIngredients!: Table<RecipeIngredient, string>;
  recipeSteps!: Table<RecipeStep, string>;
  inventoryItems!: Table<InventoryItem, string>;
  stockMovements!: Table<StockMovement, string>;
  diningTables!: Table<TableEntity, string>;
  orders!: Table<Order, string>;
  orderItems!: Table<OrderItem, string>;
  shifts!: Table<Shift, string>;
  transactions!: Table<Transaction, string>;
  voidRecords!: Table<VoidRecord, string>;
  discounts!: Table<Discount, string>;
  settings!: Table<Settings, string>;
  paymentMethodConfigs!: Table<PaymentMethodConfig, string>;

  constructor() {
    super('LogiaPosDB');

    this.version(1).stores({
      users: 'id, &username, role, isActive',
      userPermissions: 'id, [userId+permissionKey], userId',
      categories: 'id, &name',
      menuItems: 'id, categoryId, isAvailable, name',
      recipes: 'id, &menuItemId',
      recipeIngredients: 'id, recipeId, inventoryItemId',
      recipeSteps: 'id, [recipeId+stepNumber]',
      inventoryItems: 'id, &name',
      stockMovements: 'id, inventoryItemId, type, createdAt',
      diningTables: 'id, &number, status',
      orders: 'id, &orderNumber, tableId, status, createdAt, waiterId',
      orderItems: 'id, orderId, menuItemId',
      shifts: 'id, &shiftNumber, cashierId, status, startTime',
      transactions: 'id, &transactionNumber, orderId, shiftId, cashierId, paymentMethod, createdAt, isVoided',
      voidRecords: 'id, &voidNumber, orderId, transactionId, shiftId, createdAt',
      discounts: 'id, isActive',
      settings: 'id',
      paymentMethodConfigs: 'id, &providerName, methodType, isEnabled',
    });
  }
}

export const db = new LogiaPosDatabase();
