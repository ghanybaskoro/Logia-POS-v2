import { db } from '@/db/database';
import { generateUUID } from '@/utils/uuid';
import { nowISO } from '@/utils/date';
import { ORDER_NUMBER_PREFIX } from '@/config/constants';
import { OrderStatus, TableStatus } from '@/types/enums';
import type { Order, OrderItem } from '@/types/entities';
import { inventoryService } from './inventoryService';

function generateOrderNumber(): string {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).substring(2, 5).toUpperCase();
  return `${ORDER_NUMBER_PREFIX}-${ts}-${rand}`;
}

export const orderService = {
  async createOrder(
    tableId: string,
    waiterId: string,
    items: Array<{ menuItemId: string; menuItemName: string; quantity: number; unitPrice: number; specialNotes?: string }>,
    specialNotes?: string,
    discountId?: string,
    discountAmount?: number,
  ): Promise<Order> {
    const now = nowISO();
    const orderId = generateUUID();
    const orderNumber = generateOrderNumber();

    const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

    const order: Order = {
      id: orderId,
      orderNumber,
      tableId,
      waiterId,
      status: OrderStatus.Pending,
      specialNotes: specialNotes || null,
      subtotal,
      discountId: discountId || null,
      discountAmount: discountAmount || 0,
      cookingStartedAt: null,
      readyAt: null,
      servedAt: null,
      createdAt: now,
      updatedAt: now,
    };

    const orderItems: OrderItem[] = items.map((item) => ({
      id: generateUUID(),
      orderId,
      menuItemId: item.menuItemId,
      menuItemName: item.menuItemName,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      lineTotal: item.unitPrice * item.quantity,
      isAdditional: false,
      specialNotes: item.specialNotes || null,
      createdAt: now,
    }));

    await db.transaction('rw', [db.orders, db.orderItems, db.diningTables], async () => {
      await db.orders.add(order);
      await db.orderItems.bulkAdd(orderItems);
      await db.diningTables.update(tableId, {
        status: TableStatus.Occupied,
        activeOrderId: orderId,
        updatedAt: now,
      });
    });

    return order;
  },

  async addItemsToOrder(
    orderId: string,
    items: Array<{ menuItemId: string; menuItemName: string; quantity: number; unitPrice: number; specialNotes?: string }>,
  ): Promise<void> {
    const now = nowISO();
    const additionalTotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

    const orderItems: OrderItem[] = items.map((item) => ({
      id: generateUUID(),
      orderId,
      menuItemId: item.menuItemId,
      menuItemName: item.menuItemName,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      lineTotal: item.unitPrice * item.quantity,
      isAdditional: true,
      specialNotes: item.specialNotes || null,
      createdAt: now,
    }));

    await db.transaction('rw', [db.orders, db.orderItems], async () => {
      const order = await db.orders.get(orderId);
      if (!order) throw new Error('Order not found');

      await db.orderItems.bulkAdd(orderItems);
      await db.orders.update(orderId, {
        subtotal: order.subtotal + additionalTotal,
        updatedAt: now,
      });
    });
  },

  async updateStatus(orderId: string, status: OrderStatus): Promise<void> {
    const now = nowISO();
    const updates: Partial<Order> = { status, updatedAt: now };

    if (status === OrderStatus.Cooking) {
      updates.cookingStartedAt = now;
    } else if (status === OrderStatus.Ready) {
      updates.readyAt = now;
    } else if (status === OrderStatus.Served) {
      updates.servedAt = now;
    }

    await db.orders.update(orderId, updates);
  },

  async cancelOrder(orderId: string, reason: string, userId: string): Promise<void> {
    const now = nowISO();

    await db.transaction('rw', [db.orders, db.diningTables, db.voidRecords], async () => {
      const order = await db.orders.get(orderId);
      if (!order) throw new Error('Order not found');

      await db.orders.update(orderId, {
        status: OrderStatus.Cancelled,
        updatedAt: now,
      });

      // Release the table
      await db.diningTables.update(order.tableId, {
        status: TableStatus.Available,
        activeOrderId: null,
        updatedAt: now,
      });

      // Log void record for cancellation
      await db.voidRecords.add({
        id: generateUUID(),
        voidNumber: `VOID-${Date.now().toString(36).toUpperCase()}`,
        orderId,
        transactionId: null,
        shiftId: null,
        voidType: 'cancel_before_payment' as any,
        voidReason: reason as any,
        voidNotes: null,
        voidedBy: userId,
        voidAmount: 0,
        createdAt: now,
      });
    });
  },

  async markPaid(orderId: string): Promise<void> {
    const now = nowISO();
    const order = await db.orders.get(orderId);
    if (!order) throw new Error('Order not found');

    await db.transaction('rw', [db.orders, db.diningTables], async () => {
      await db.orders.update(orderId, {
        status: OrderStatus.Paid,
        updatedAt: now,
      });

      await db.diningTables.update(order.tableId, {
        status: TableStatus.Available,
        activeOrderId: null,
        updatedAt: now,
      });
    });

    // Auto-deduct stock
    await inventoryService.deductStockForOrder(orderId);
  },

  async getOrderItems(orderId: string): Promise<OrderItem[]> {
    return db.orderItems.where('orderId').equals(orderId).toArray();
  },
};
