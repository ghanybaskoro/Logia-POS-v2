/**
 * Inventory Service — Phase B real implementation tests
 * Source: F-004 (Stock Management), F-012 (Low Stock Notification)
 * Entities: InventoryItem, StockMovement
 * Endpoints: EP-023..EP-028
 * Flow: UF-003
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { inventoryService } from '@/services/inventoryService';
import { StockMovementType } from '@/types/enums';

// Mock db module
vi.mock('@/db/database', () => ({
  db: {
    inventoryItems: {
      add: vi.fn(),
      get: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    stockMovements: {
      add: vi.fn(),
      where: vi.fn(),
    },
    orderItems: {
      where: vi.fn(),
    },
    recipes: {
      where: vi.fn(),
    },
    recipeIngredients: {
      where: vi.fn(),
    },
    transaction: vi.fn(),
  },
}));

import { db } from '@/db/database';

describe('inventoryService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(db.transaction).mockImplementation(async (_mode: any, _tables: any, fn: any) => fn());
  });

  describe('createItem', () => {
    it('should create a new inventory item', async () => {
      vi.mocked(db.inventoryItems.add).mockResolvedValue('inv-1' as any);

      const result = await inventoryService.createItem({
        name: 'Beras',
        quantity: 25,
        unit: 'kg',
        minimumThreshold: 5,
      });

      expect(result.name).toBe('Beras');
      expect(result.quantity).toBe(25);
      expect(result.unit).toBe('kg');
      expect(result.minimumThreshold).toBe(5);
      expect(result.id).toBeDefined();
    });

    it('should default minimumThreshold to null if not provided', async () => {
      vi.mocked(db.inventoryItems.add).mockResolvedValue('inv-1' as any);

      const result = await inventoryService.createItem({
        name: 'Garam',
        quantity: 10,
        unit: 'kg',
      });

      expect(result.minimumThreshold).toBeNull();
    });
  });

  describe('restock', () => {
    // F-004 AC: Owner can manually add stock (restocking)
    it('should add stock to an inventory item', async () => {
      vi.mocked(db.inventoryItems.get).mockResolvedValue({
        id: 'inv-1',
        name: 'Beras',
        quantity: 25,
        unit: 'kg',
      } as any);
      vi.mocked(db.inventoryItems.update).mockResolvedValue(1 as any);
      vi.mocked(db.stockMovements.add).mockResolvedValue('sm-1' as any);

      await inventoryService.restock('inv-1', 10, 'user-1');

      expect(db.inventoryItems.update).toHaveBeenCalledWith(
        'inv-1',
        expect.objectContaining({ quantity: 35 }),
      );
      expect(db.stockMovements.add).toHaveBeenCalledWith(
        expect.objectContaining({
          inventoryItemId: 'inv-1',
          type: StockMovementType.Restock,
          quantityChange: 10,
          reason: 'Restock',
        }),
      );
    });

    it('should throw error for non-existent item', async () => {
      vi.mocked(db.inventoryItems.get).mockResolvedValue(undefined);

      await expect(
        inventoryService.restock('inv-nonexistent', 10, 'user-1')
      ).rejects.toThrow('Inventory item not found');
    });
  });

  describe('adjustStock', () => {
    // F-004 AC: Owner can adjust stock with reason
    it('should adjust stock to new quantity', async () => {
      vi.mocked(db.inventoryItems.get).mockResolvedValue({
        id: 'inv-1',
        name: 'Beras',
        quantity: 25,
        unit: 'kg',
      } as any);
      vi.mocked(db.inventoryItems.update).mockResolvedValue(1 as any);
      vi.mocked(db.stockMovements.add).mockResolvedValue('sm-1' as any);

      await inventoryService.adjustStock('inv-1', 20, 'Spoilage', 'user-1');

      expect(db.inventoryItems.update).toHaveBeenCalledWith(
        'inv-1',
        expect.objectContaining({ quantity: 20 }),
      );
      expect(db.stockMovements.add).toHaveBeenCalledWith(
        expect.objectContaining({
          type: StockMovementType.Adjustment,
          quantityChange: -5, // 20 - 25
          reason: 'Spoilage',
        }),
      );
    });

    it('should record positive adjustment correctly', async () => {
      vi.mocked(db.inventoryItems.get).mockResolvedValue({
        id: 'inv-1',
        quantity: 10,
      } as any);
      vi.mocked(db.inventoryItems.update).mockResolvedValue(1 as any);
      vi.mocked(db.stockMovements.add).mockResolvedValue('sm-1' as any);

      await inventoryService.adjustStock('inv-1', 15, 'Correction', 'user-1');

      expect(db.stockMovements.add).toHaveBeenCalledWith(
        expect.objectContaining({
          quantityChange: 5, // 15 - 10
        }),
      );
    });

    it('should throw error for non-existent item', async () => {
      vi.mocked(db.inventoryItems.get).mockResolvedValue(undefined);

      await expect(
        inventoryService.adjustStock('inv-nonexistent', 10, 'Reason', 'user-1')
      ).rejects.toThrow('Inventory item not found');
    });
  });

  describe('deductStockForOrder', () => {
    // F-004 AC: Stock auto-decreases when orders are placed based on recipe ingredients
    it('should auto-deduct stock based on recipe ingredients', async () => {
      // Order has 2x Nasi Goreng
      vi.mocked(db.orderItems.where).mockReturnValue({
        equals: vi.fn().mockReturnValue({
          toArray: vi.fn().mockResolvedValue([
            { id: 'oi-1', orderId: 'ord-1', menuItemId: 'm1', quantity: 2 },
          ]),
        }),
      } as any);

      // Recipe for Nasi Goreng
      vi.mocked(db.recipes.where).mockReturnValue({
        equals: vi.fn().mockReturnValue({
          first: vi.fn().mockResolvedValue({ id: 'r1', menuItemId: 'm1' }),
        }),
      } as any);

      // Ingredients: 0.5 kg Beras per portion
      vi.mocked(db.recipeIngredients.where).mockReturnValue({
        equals: vi.fn().mockReturnValue({
          toArray: vi.fn().mockResolvedValue([
            { id: 'ri-1', recipeId: 'r1', inventoryItemId: 'inv-1', quantity: 0.5 },
          ]),
        }),
      } as any);

      vi.mocked(db.inventoryItems.get).mockResolvedValue({
        id: 'inv-1',
        quantity: 25,
      } as any);
      vi.mocked(db.inventoryItems.update).mockResolvedValue(1 as any);
      vi.mocked(db.stockMovements.add).mockResolvedValue('sm-1' as any);

      await inventoryService.deductStockForOrder('ord-1');

      // 0.5 * 2 = 1.0 kg deducted -> 25 - 1.0 = 24
      expect(db.inventoryItems.update).toHaveBeenCalledWith(
        'inv-1',
        expect.objectContaining({ quantity: 24 }),
      );
      expect(db.stockMovements.add).toHaveBeenCalledWith(
        expect.objectContaining({
          type: StockMovementType.AutoDeduction,
          quantityChange: -1, // 0.5 * 2
        }),
      );
    });

    // Items without recipes are skipped
    it('should skip menu items without recipes', async () => {
      vi.mocked(db.orderItems.where).mockReturnValue({
        equals: vi.fn().mockReturnValue({
          toArray: vi.fn().mockResolvedValue([
            { id: 'oi-1', orderId: 'ord-1', menuItemId: 'm1', quantity: 1 },
          ]),
        }),
      } as any);

      vi.mocked(db.recipes.where).mockReturnValue({
        equals: vi.fn().mockReturnValue({
          first: vi.fn().mockResolvedValue(null), // no recipe
        }),
      } as any);

      // Should complete without error
      await inventoryService.deductStockForOrder('ord-1');

      expect(db.inventoryItems.update).not.toHaveBeenCalled();
    });
  });

  describe('updateItem', () => {
    it('should update item properties', async () => {
      vi.mocked(db.inventoryItems.update).mockResolvedValue(1 as any);

      await inventoryService.updateItem('inv-1', { name: 'Beras Premium', minimumThreshold: 10 });

      expect(db.inventoryItems.update).toHaveBeenCalledWith(
        'inv-1',
        expect.objectContaining({
          name: 'Beras Premium',
          minimumThreshold: 10,
        }),
      );
    });
  });

  describe('deleteItem', () => {
    it('should delete an inventory item', async () => {
      vi.mocked(db.inventoryItems.delete).mockResolvedValue(undefined);

      await inventoryService.deleteItem('inv-1');

      expect(db.inventoryItems.delete).toHaveBeenCalledWith('inv-1');
    });
  });

  describe('getMovements', () => {
    // F-004 AC: System shows stock movement history (in/out log)
    it('should return movements for a specific item', async () => {
      const mockMovements = [
        { id: 'sm-1', type: StockMovementType.Restock, quantityChange: 10 },
        { id: 'sm-2', type: StockMovementType.AutoDeduction, quantityChange: -0.5 },
      ];
      vi.mocked(db.stockMovements.where).mockReturnValue({
        equals: vi.fn().mockReturnValue({
          reverse: vi.fn().mockReturnValue({
            sortBy: vi.fn().mockResolvedValue(mockMovements),
          }),
        }),
      } as any);

      const result = await inventoryService.getMovements('inv-1');
      expect(result).toHaveLength(2);
      expect(result[0].type).toBe(StockMovementType.Restock);
    });
  });
});
