/**
 * Order Service — Phase B real implementation tests
 * Source: F-001 (Digital Order Management), F-002 (Kitchen Display), F-017 (Void/Cancel)
 * Entities: Order, OrderItem, Table
 * Endpoints: EP-031..EP-037
 * Flows: UF-001, UF-008, UF-009, UF-010
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { orderService } from '@/services/orderService';
import { OrderStatus, TableStatus } from '@/types/enums';

// Mock db module
vi.mock('@/db/database', () => ({
  db: {
    orders: {
      add: vi.fn(),
      get: vi.fn(),
      update: vi.fn(),
      where: vi.fn(),
    },
    orderItems: {
      bulkAdd: vi.fn(),
      where: vi.fn(),
    },
    diningTables: {
      update: vi.fn(),
      get: vi.fn(),
    },
    voidRecords: {
      add: vi.fn(),
    },
    transaction: vi.fn(),
  },
}));

// Mock inventoryService
vi.mock('@/services/inventoryService', () => ({
  inventoryService: {
    deductStockForOrder: vi.fn(),
  },
}));

import { db } from '@/db/database';

describe('orderService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(db.transaction).mockImplementation(async (_mode: any, _tables: any, fn: any) => fn());
  });

  describe('createOrder', () => {
    // F-001 AC: Waiter can create a new order by selecting menu items and assigning to a table
    it('should create a new order with items assigned to a table', async () => {
      vi.mocked(db.orders.add).mockResolvedValue('ord-1' as any);
      vi.mocked(db.orderItems.bulkAdd).mockResolvedValue(undefined as any);
      vi.mocked(db.diningTables.update).mockResolvedValue(1 as any);

      const result = await orderService.createOrder(
        'tbl-1',
        'user-1',
        [{ menuItemId: 'm1', menuItemName: 'Nasi Goreng', quantity: 2, unitPrice: 25000 }],
      );

      expect(result.status).toBe(OrderStatus.Pending);
      expect(result.tableId).toBe('tbl-1');
      expect(result.waiterId).toBe('user-1');
    });

    // F-001 AC: Order total is auto-calculated based on menu item prices and quantities
    it('should auto-calculate subtotal from item prices and quantities', async () => {
      vi.mocked(db.orders.add).mockResolvedValue('ord-1' as any);
      vi.mocked(db.orderItems.bulkAdd).mockResolvedValue(undefined as any);
      vi.mocked(db.diningTables.update).mockResolvedValue(1 as any);

      const result = await orderService.createOrder(
        'tbl-1',
        'user-1',
        [
          { menuItemId: 'm1', menuItemName: 'Nasi Goreng', quantity: 2, unitPrice: 25000 },
          { menuItemId: 'm2', menuItemName: 'Es Teh', quantity: 1, unitPrice: 10000 },
        ],
      );

      expect(result.subtotal).toBe(60000); // 2*25000 + 1*10000
    });

    // Order should have auto-generated orderNumber
    it('should generate order number with ORD prefix', async () => {
      vi.mocked(db.orders.add).mockResolvedValue('ord-1' as any);
      vi.mocked(db.orderItems.bulkAdd).mockResolvedValue(undefined as any);
      vi.mocked(db.diningTables.update).mockResolvedValue(1 as any);

      const result = await orderService.createOrder(
        'tbl-1',
        'user-1',
        [{ menuItemId: 'm1', menuItemName: 'Nasi Goreng', quantity: 1, unitPrice: 25000 }],
      );

      expect(result.orderNumber).toMatch(/^ORD-/);
    });

    // Table status should be updated to Occupied
    it('should update table status to Occupied', async () => {
      vi.mocked(db.orders.add).mockResolvedValue('ord-1' as any);
      vi.mocked(db.orderItems.bulkAdd).mockResolvedValue(undefined as any);
      vi.mocked(db.diningTables.update).mockResolvedValue(1 as any);

      await orderService.createOrder(
        'tbl-1',
        'user-1',
        [{ menuItemId: 'm1', menuItemName: 'Nasi Goreng', quantity: 1, unitPrice: 25000 }],
      );

      expect(db.diningTables.update).toHaveBeenCalledWith(
        'tbl-1',
        expect.objectContaining({
          status: TableStatus.Occupied,
          activeOrderId: expect.any(String),
        }),
      );
    });
  });

  describe('addItemsToOrder (Tambah Pesanan)', () => {
    const mockOrder = {
      id: 'ord-1',
      orderNumber: 'ORD-001',
      subtotal: 50000,
      status: OrderStatus.Cooking,
    };

    beforeEach(() => {
      vi.mocked(db.orders.get).mockResolvedValue(mockOrder as any);
      vi.mocked(db.orderItems.bulkAdd).mockResolvedValue(undefined as any);
      vi.mocked(db.orders.update).mockResolvedValue(1 as any);
    });

    // F-001 AC: Additional items are appended to existing order
    it('should add additional items to existing active order', async () => {
      await orderService.addItemsToOrder('ord-1', [
        { menuItemId: 'm3', menuItemName: 'Sate', quantity: 1, unitPrice: 30000 },
      ]);

      expect(db.orderItems.bulkAdd).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            orderId: 'ord-1',
            menuItemId: 'm3',
            isAdditional: true,
          }),
        ]),
      );
    });

    // F-001 AC: Order total updates automatically after adding items
    it('should recalculate order subtotal after adding items', async () => {
      await orderService.addItemsToOrder('ord-1', [
        { menuItemId: 'm3', menuItemName: 'Sate', quantity: 1, unitPrice: 30000 },
      ]);

      expect(db.orders.update).toHaveBeenCalledWith(
        'ord-1',
        expect.objectContaining({
          subtotal: 80000, // 50000 + 30000
        }),
      );
    });

    // EP-034: Cannot add to non-existent order
    it('should throw error for non-existent order', async () => {
      vi.mocked(db.orders.get).mockResolvedValue(undefined);

      await expect(
        orderService.addItemsToOrder('ord-nonexistent', [
          { menuItemId: 'm1', menuItemName: 'Test', quantity: 1, unitPrice: 10000 },
        ])
      ).rejects.toThrow('Order not found');
    });

    // F-001 BR: Additional items are marked with isAdditional flag
    it('should mark new items as isAdditional=true', async () => {
      await orderService.addItemsToOrder('ord-1', [
        { menuItemId: 'm2', menuItemName: 'Es Teh', quantity: 1, unitPrice: 10000 },
      ]);

      expect(db.orderItems.bulkAdd).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ isAdditional: true }),
        ]),
      );
    });
  });

  describe('updateStatus', () => {
    // F-002 AC: Chef can update order status with a single tap
    it('should transition order to cooking and set cookingStartedAt', async () => {
      vi.mocked(db.orders.update).mockResolvedValue(1 as any);

      await orderService.updateStatus('ord-1', OrderStatus.Cooking);

      expect(db.orders.update).toHaveBeenCalledWith(
        'ord-1',
        expect.objectContaining({
          status: OrderStatus.Cooking,
          cookingStartedAt: expect.any(String),
        }),
      );
    });

    // F-002 AC: When order is marked ready
    it('should set readyAt when transitioning to ready', async () => {
      vi.mocked(db.orders.update).mockResolvedValue(1 as any);

      await orderService.updateStatus('ord-1', OrderStatus.Ready);

      expect(db.orders.update).toHaveBeenCalledWith(
        'ord-1',
        expect.objectContaining({
          status: OrderStatus.Ready,
          readyAt: expect.any(String),
        }),
      );
    });

    // F-002 AC: Waiter can mark order as served
    it('should set servedAt when transitioning to served', async () => {
      vi.mocked(db.orders.update).mockResolvedValue(1 as any);

      await orderService.updateStatus('ord-1', OrderStatus.Served);

      expect(db.orders.update).toHaveBeenCalledWith(
        'ord-1',
        expect.objectContaining({
          status: OrderStatus.Served,
          servedAt: expect.any(String),
        }),
      );
    });
  });

  describe('cancelOrder', () => {
    const mockOrder = {
      id: 'ord-1',
      tableId: 'tbl-1',
      status: OrderStatus.Pending,
    };

    beforeEach(() => {
      vi.mocked(db.orders.get).mockResolvedValue(mockOrder as any);
      vi.mocked(db.orders.update).mockResolvedValue(1 as any);
      vi.mocked(db.diningTables.update).mockResolvedValue(1 as any);
      vi.mocked(db.voidRecords.add).mockResolvedValue('vr-1' as any);
    });

    // F-017 AC: Cashier can cancel an unpaid order
    it('should cancel an order and set status to cancelled', async () => {
      await orderService.cancelOrder('ord-1', 'customer_batal', 'user-1');

      expect(db.orders.update).toHaveBeenCalledWith(
        'ord-1',
        expect.objectContaining({
          status: OrderStatus.Cancelled,
        }),
      );
    });

    // Cancel should release the table
    it('should release the table to Available status', async () => {
      await orderService.cancelOrder('ord-1', 'customer_batal', 'user-1');

      expect(db.diningTables.update).toHaveBeenCalledWith(
        'tbl-1',
        expect.objectContaining({
          status: TableStatus.Available,
          activeOrderId: null,
        }),
      );
    });

    // F-017 BR: Void record is created for cancellation
    it('should create a void record for the cancellation', async () => {
      await orderService.cancelOrder('ord-1', 'customer_batal', 'user-1');

      expect(db.voidRecords.add).toHaveBeenCalledWith(
        expect.objectContaining({
          orderId: 'ord-1',
          voidedBy: 'user-1',
        }),
      );
    });

    // Cancel non-existent order
    it('should throw error for non-existent order', async () => {
      vi.mocked(db.orders.get).mockResolvedValue(undefined);

      await expect(
        orderService.cancelOrder('ord-nonexistent', 'reason', 'user-1')
      ).rejects.toThrow('Order not found');
    });
  });

  describe('getOrderItems', () => {
    it('should return items for a given order', async () => {
      const mockItems = [
        { id: 'oi-1', orderId: 'ord-1', menuItemName: 'Nasi Goreng', quantity: 2 },
      ];
      vi.mocked(db.orderItems.where).mockReturnValue({
        equals: vi.fn().mockReturnValue({
          toArray: vi.fn().mockResolvedValue(mockItems),
        }),
      } as any);

      const items = await orderService.getOrderItems('ord-1');
      expect(items).toHaveLength(1);
      expect(items[0].menuItemName).toBe('Nasi Goreng');
    });
  });

  describe('markPaid', () => {
    it('should update order to paid and release table', async () => {
      const mockOrder = { id: 'ord-1', tableId: 'tbl-1' };
      vi.mocked(db.orders.get).mockResolvedValue(mockOrder as any);
      vi.mocked(db.orders.update).mockResolvedValue(1 as any);
      vi.mocked(db.diningTables.update).mockResolvedValue(1 as any);

      await orderService.markPaid('ord-1');

      expect(db.orders.update).toHaveBeenCalledWith(
        'ord-1',
        expect.objectContaining({
          status: OrderStatus.Paid,
        }),
      );
      expect(db.diningTables.update).toHaveBeenCalledWith(
        'tbl-1',
        expect.objectContaining({
          status: TableStatus.Available,
          activeOrderId: null,
        }),
      );
    });
  });
});
