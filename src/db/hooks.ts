import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './database';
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
} from '../types/entities';
import { OrderStatus, ShiftStatus } from '../types/enums';

// Users
export function useUsers() {
  return useLiveQuery(() => db.users.toArray()) as User[] | undefined;
}

export function useUser(id: string | undefined) {
  return useLiveQuery(() => (id ? db.users.get(id) : undefined), [id]) as User | undefined;
}

export function useUserByUsername(username: string | undefined) {
  return useLiveQuery(
    () => (username ? db.users.where('username').equals(username).first() : undefined),
    [username],
  ) as User | undefined;
}

// User Permissions
export function useUserPermissions(userId: string | undefined) {
  return useLiveQuery(
    () => (userId ? db.userPermissions.where('userId').equals(userId).toArray() : []),
    [userId],
  ) as UserPermission[] | undefined;
}

// Categories
export function useCategories() {
  return useLiveQuery(() => db.categories.orderBy('name').toArray()) as Category[] | undefined;
}

export function useCategory(id: string | undefined) {
  return useLiveQuery(() => (id ? db.categories.get(id) : undefined), [id]) as Category | undefined;
}

// Menu Items
export function useMenuItems(categoryId?: string) {
  return useLiveQuery(() => {
    if (categoryId) {
      return db.menuItems.where('categoryId').equals(categoryId).toArray();
    }
    return db.menuItems.toArray();
  }, [categoryId]) as MenuItem[] | undefined;
}

export function useAvailableMenuItems(categoryId?: string) {
  return useLiveQuery(() => {
    let query = db.menuItems.where('isAvailable').equals(1);
    if (categoryId) {
      return query.and((item) => item.categoryId === categoryId).toArray();
    }
    return query.toArray();
  }, [categoryId]) as MenuItem[] | undefined;
}

export function useMenuItem(id: string | undefined) {
  return useLiveQuery(() => (id ? db.menuItems.get(id) : undefined), [id]) as MenuItem | undefined;
}

// Recipes
export function useRecipes() {
  return useLiveQuery(() => db.recipes.toArray()) as Recipe[] | undefined;
}

export function useRecipe(id: string | undefined) {
  return useLiveQuery(() => (id ? db.recipes.get(id) : undefined), [id]) as Recipe | undefined;
}

export function useRecipeByMenuItem(menuItemId: string | undefined) {
  return useLiveQuery(
    () => (menuItemId ? db.recipes.where('menuItemId').equals(menuItemId).first() : undefined),
    [menuItemId],
  ) as Recipe | undefined;
}

// Recipe Ingredients
export function useRecipeIngredients(recipeId: string | undefined) {
  return useLiveQuery(
    () => (recipeId ? db.recipeIngredients.where('recipeId').equals(recipeId).toArray() : []),
    [recipeId],
  ) as RecipeIngredient[] | undefined;
}

// Recipe Steps
export function useRecipeSteps(recipeId: string | undefined) {
  return useLiveQuery(
    () =>
      recipeId
        ? db.recipeSteps.where('[recipeId+stepNumber]').between([recipeId, Dexie.minKey], [recipeId, Dexie.maxKey]).toArray()
        : [],
    [recipeId],
  ) as RecipeStep[] | undefined;
}

// Inventory Items
export function useInventoryItems() {
  return useLiveQuery(() => db.inventoryItems.toArray()) as InventoryItem[] | undefined;
}

export function useInventoryItem(id: string | undefined) {
  return useLiveQuery(() => (id ? db.inventoryItems.get(id) : undefined), [id]) as InventoryItem | undefined;
}

export function useLowStockItems() {
  return useLiveQuery(() =>
    db.inventoryItems
      .filter((item) => item.minimumThreshold !== null && item.quantity <= item.minimumThreshold)
      .toArray(),
  ) as InventoryItem[] | undefined;
}

// Stock Movements
export function useStockMovements(inventoryItemId: string | undefined) {
  return useLiveQuery(
    () =>
      inventoryItemId
        ? db.stockMovements.where('inventoryItemId').equals(inventoryItemId).reverse().sortBy('createdAt')
        : [],
    [inventoryItemId],
  ) as StockMovement[] | undefined;
}

// Tables
export function useTables() {
  return useLiveQuery(() => db.diningTables.orderBy('number').toArray()) as Table[] | undefined;
}

export function useTable(id: string | undefined) {
  return useLiveQuery(() => (id ? db.diningTables.get(id) : undefined), [id]) as Table | undefined;
}

// Orders
export function useOrders(status?: OrderStatus) {
  return useLiveQuery(() => {
    if (status) {
      return db.orders.where('status').equals(status).reverse().sortBy('createdAt');
    }
    return db.orders.reverse().sortBy('createdAt');
  }, [status]) as Order[] | undefined;
}

export function useActiveOrders() {
  return useLiveQuery(() =>
    db.orders
      .where('status')
      .anyOf([OrderStatus.Pending, OrderStatus.Cooking, OrderStatus.Ready, OrderStatus.Served])
      .reverse()
      .sortBy('createdAt'),
  ) as Order[] | undefined;
}

export function useOrder(id: string | undefined) {
  return useLiveQuery(() => (id ? db.orders.get(id) : undefined), [id]) as Order | undefined;
}

export function useKitchenQueue() {
  return useLiveQuery(() =>
    db.orders
      .where('status')
      .anyOf([OrderStatus.Pending, OrderStatus.Cooking, OrderStatus.Ready])
      .sortBy('createdAt'),
  ) as Order[] | undefined;
}

// Order Items
export function useOrderItems(orderId: string | undefined) {
  return useLiveQuery(
    () => (orderId ? db.orderItems.where('orderId').equals(orderId).toArray() : []),
    [orderId],
  ) as OrderItem[] | undefined;
}

// Shifts
export function useShifts() {
  return useLiveQuery(() => db.shifts.reverse().sortBy('startTime')) as Shift[] | undefined;
}

export function useShift(id: string | undefined) {
  return useLiveQuery(() => (id ? db.shifts.get(id) : undefined), [id]) as Shift | undefined;
}

export function useActiveShift(cashierId: string | undefined) {
  return useLiveQuery(
    () =>
      cashierId
        ? db.shifts
            .where('cashierId')
            .equals(cashierId)
            .and((s) => s.status === ShiftStatus.Open)
            .first()
        : undefined,
    [cashierId],
  ) as Shift | undefined;
}

// Transactions
export function useTransactions() {
  return useLiveQuery(() => db.transactions.reverse().sortBy('createdAt')) as Transaction[] | undefined;
}

export function useTransaction(id: string | undefined) {
  return useLiveQuery(() => (id ? db.transactions.get(id) : undefined), [id]) as Transaction | undefined;
}

export function useTransactionsByShift(shiftId: string | undefined) {
  return useLiveQuery(
    () => (shiftId ? db.transactions.where('shiftId').equals(shiftId).toArray() : []),
    [shiftId],
  ) as Transaction[] | undefined;
}

// Void Records
export function useVoidRecords() {
  return useLiveQuery(() => db.voidRecords.reverse().sortBy('createdAt')) as VoidRecord[] | undefined;
}

export function useVoidRecordsByOrder(orderId: string | undefined) {
  return useLiveQuery(
    () => (orderId ? db.voidRecords.where('orderId').equals(orderId).toArray() : []),
    [orderId],
  ) as VoidRecord[] | undefined;
}

// Discounts
export function useDiscounts(activeOnly?: boolean) {
  return useLiveQuery(() => {
    if (activeOnly) {
      return db.discounts.where('isActive').equals(1).toArray();
    }
    return db.discounts.toArray();
  }, [activeOnly]) as Discount[] | undefined;
}

export function useDiscount(id: string | undefined) {
  return useLiveQuery(() => (id ? db.discounts.get(id) : undefined), [id]) as Discount | undefined;
}

// Settings (singleton)
export function useSettings() {
  return useLiveQuery(() => db.settings.toCollection().first()) as Settings | undefined;
}

// Payment Method Configs
export function usePaymentMethodConfigs(enabledOnly?: boolean) {
  return useLiveQuery(() => {
    if (enabledOnly) {
      return db.paymentMethodConfigs.where('isEnabled').equals(1).toArray();
    }
    return db.paymentMethodConfigs.toArray();
  }, [enabledOnly]) as PaymentMethodConfig[] | undefined;
}

export function usePaymentMethodConfig(id: string | undefined) {
  return useLiveQuery(
    () => (id ? db.paymentMethodConfigs.get(id) : undefined),
    [id],
  ) as PaymentMethodConfig | undefined;
}
