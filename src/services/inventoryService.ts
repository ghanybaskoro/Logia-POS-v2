import { db } from '@/db/database';
import { generateUUID } from '@/utils/uuid';
import { nowISO } from '@/utils/date';
import { StockMovementType } from '@/types/enums';
import type { InventoryItem, StockMovement } from '@/types/entities';

export const inventoryService = {
  async deductStockForOrder(orderId: string): Promise<void> {
    const orderItems = await db.orderItems.where('orderId').equals(orderId).toArray();
    const now = nowISO();

    for (const item of orderItems) {
      // Find recipe for this menu item
      const recipe = await db.recipes.where('menuItemId').equals(item.menuItemId).first();
      if (!recipe) continue;

      // Get recipe ingredients
      const ingredients = await db.recipeIngredients.where('recipeId').equals(recipe.id).toArray();

      for (const ingredient of ingredients) {
        if (!ingredient.inventoryItemId) continue;

        const deductQty = ingredient.quantity * item.quantity;

        await db.transaction('rw', [db.inventoryItems, db.stockMovements], async () => {
          const inventoryItem = await db.inventoryItems.get(ingredient.inventoryItemId!);
          if (!inventoryItem) return;

          const newQty = Math.max(0, inventoryItem.quantity - deductQty);
          await db.inventoryItems.update(ingredient.inventoryItemId!, {
            quantity: newQty,
            updatedAt: now,
          });

          await db.stockMovements.add({
            id: generateUUID(),
            inventoryItemId: ingredient.inventoryItemId!,
            type: StockMovementType.AutoDeduction,
            quantityChange: -deductQty,
            reason: `Pesanan ${orderId}`,
            orderId,
            userId: null,
            createdAt: now,
          });
        });
      }
    }
  },

  async restock(itemId: string, quantity: number, userId: string): Promise<void> {
    const now = nowISO();

    await db.transaction('rw', [db.inventoryItems, db.stockMovements], async () => {
      const item = await db.inventoryItems.get(itemId);
      if (!item) throw new Error('Inventory item not found');

      await db.inventoryItems.update(itemId, {
        quantity: item.quantity + quantity,
        updatedAt: now,
      });

      await db.stockMovements.add({
        id: generateUUID(),
        inventoryItemId: itemId,
        type: StockMovementType.Restock,
        quantityChange: quantity,
        reason: 'Restock',
        orderId: null,
        userId,
        createdAt: now,
      });
    });
  },

  async adjustStock(itemId: string, newQuantity: number, reason: string, userId: string): Promise<void> {
    const now = nowISO();

    await db.transaction('rw', [db.inventoryItems, db.stockMovements], async () => {
      const item = await db.inventoryItems.get(itemId);
      if (!item) throw new Error('Inventory item not found');

      const change = newQuantity - item.quantity;

      await db.inventoryItems.update(itemId, {
        quantity: newQuantity,
        updatedAt: now,
      });

      await db.stockMovements.add({
        id: generateUUID(),
        inventoryItemId: itemId,
        type: StockMovementType.Adjustment,
        quantityChange: change,
        reason,
        orderId: null,
        userId,
        createdAt: now,
      });
    });
  },

  async createItem(data: { name: string; quantity: number; unit: string; minimumThreshold?: number }): Promise<InventoryItem> {
    const now = nowISO();
    const item: InventoryItem = {
      id: generateUUID(),
      name: data.name,
      quantity: data.quantity,
      unit: data.unit,
      minimumThreshold: data.minimumThreshold ?? null,
      createdAt: now,
      updatedAt: now,
    };
    await db.inventoryItems.add(item);
    return item;
  },

  async updateItem(id: string, data: Partial<Pick<InventoryItem, 'name' | 'unit' | 'minimumThreshold'>>): Promise<void> {
    await db.inventoryItems.update(id, { ...data, updatedAt: nowISO() });
  },

  async deleteItem(id: string): Promise<void> {
    await db.inventoryItems.delete(id);
  },

  async getMovements(itemId: string): Promise<StockMovement[]> {
    return db.stockMovements.where('inventoryItemId').equals(itemId).reverse().sortBy('createdAt');
  },
};
