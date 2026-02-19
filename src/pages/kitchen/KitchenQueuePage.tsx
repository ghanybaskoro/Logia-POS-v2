import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/database';
import { orderService } from '@/services/orderService';
import { useOrderStore } from '@/stores/orderStore';
import { useUiStore } from '@/stores/uiStore';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ElapsedTimer } from '@/components/common/ElapsedTimer';
import { OrderStatus, VoidReason } from '@/types/enums';
import { KITCHEN_LATE_THRESHOLD_MINUTES } from '@/config/constants';
import { getElapsedMinutes, nowISO } from '@/utils/date';
import type { Order, OrderItem } from '@/types/entities';

export default function KitchenQueuePage() {
  const navigate = useNavigate();
  const addToast = useUiStore((s) => s.addToast);
  const pushKitchenReady = useOrderStore((s) => s.pushKitchenReady);
  const [newOrderAlert, setNewOrderAlert] = useState<string | null>(null);
  const prevOrderCountRef = useRef(0);

  // Get all active kitchen orders
  const orders = useLiveQuery(
    () => db.orders.where('status').anyOf([OrderStatus.Pending, OrderStatus.Cooking, OrderStatus.Ready]).toArray(),
    [],
  );

  // Detect new orders for alert
  useEffect(() => {
    if (!orders) return;
    const pendingOrders = orders.filter((o) => o.status === OrderStatus.Pending);
    if (pendingOrders.length > prevOrderCountRef.current && prevOrderCountRef.current > 0) {
      const newest = pendingOrders[pendingOrders.length - 1];
      if (newest) {
        setNewOrderAlert(`Pesanan Baru!`);
        // Play audio alert
        try {
          const audio = new Audio('data:audio/wav;base64,UklGRl9vT19XQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgA');
          audio.play().catch(() => {});
        } catch {}
        setTimeout(() => setNewOrderAlert(null), 5000);
      }
    }
    prevOrderCountRef.current = pendingOrders.length;
  }, [orders]);

  const pendingOrders = (orders || []).filter((o) => o.status === OrderStatus.Pending);
  const cookingOrders = (orders || []).filter((o) => o.status === OrderStatus.Cooking);
  const readyOrders = (orders || []).filter((o) => o.status === OrderStatus.Ready);

  const todayOrders = useLiveQuery(async () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return db.orders.where('createdAt').above(today.toISOString()).count();
  }, []);

  const handleStartCooking = async (orderId: string) => {
    try {
      await orderService.updateStatus(orderId, OrderStatus.Cooking);
    } catch {
      addToast({ type: 'error', message: 'Gagal memulai masak' });
    }
  };

  const handleMarkReady = async (order: Order) => {
    try {
      await orderService.updateStatus(order.id, OrderStatus.Ready);

      // Get order items for notification
      const items = await db.orderItems.where('orderId').equals(order.id).toArray();
      const table = await db.diningTables.get(order.tableId);

      pushKitchenReady({
        orderId: order.id,
        orderNumber: order.orderNumber,
        tableNumber: table?.number ?? 0,
        items: items.map((i) => ({ name: i.menuItemName, quantity: i.quantity })),
        timestamp: nowISO(),
      });

      addToast({ type: 'success', message: 'Pesanan ditandai siap' });
    } catch {
      addToast({ type: 'error', message: 'Gagal menandai siap' });
    }
  };

  return (
    <div className="space-y-4">
      {/* New Order Alert */}
      {newOrderAlert && (
        <div className="bg-warning/15 border border-warning/30 rounded-lg p-3 text-center animate-pulse">
          <p className="text-warning font-bold">{newOrderAlert}</p>
        </div>
      )}

      {/* Kanban Columns */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Pending */}
        <div>
          <h3 className="text-sm font-semibold text-warning mb-2 flex items-center gap-2">
            Menunggu <Badge variant="warning" size="sm">{pendingOrders.length}</Badge>
          </h3>
          <div className="space-y-2">
            {pendingOrders.map((order) => (
              <KitchenOrderCard
                key={order.id}
                order={order}
                variant="pending"
                onAction={() => handleStartCooking(order.id)}
                actionLabel="Mulai Masak"
                onItemClick={(menuItemId) => navigate(`/kitchen/recipe/${menuItemId}`)}
              />
            ))}
          </div>
        </div>

        {/* Cooking */}
        <div>
          <h3 className="text-sm font-semibold text-info mb-2 flex items-center gap-2">
            Dimasak <Badge variant="info" size="sm">{cookingOrders.length}</Badge>
          </h3>
          <div className="space-y-2">
            {cookingOrders.map((order) => (
              <KitchenOrderCard
                key={order.id}
                order={order}
                variant="cooking"
                onAction={() => handleMarkReady(order)}
                actionLabel="Siap Diantar"
                onItemClick={(menuItemId) => navigate(`/kitchen/recipe/${menuItemId}`)}
              />
            ))}
          </div>
        </div>

        {/* Ready */}
        <div>
          <h3 className="text-sm font-semibold text-success mb-2 flex items-center gap-2">
            Siap Antar <Badge variant="success" size="sm">{readyOrders.length}</Badge>
          </h3>
          <div className="space-y-2">
            {readyOrders.map((order) => (
              <KitchenOrderCard
                key={order.id}
                order={order}
                variant="ready"
                onItemClick={(menuItemId) => navigate(`/kitchen/recipe/${menuItemId}`)}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Stats Bar */}
      <div className="bg-surface border border-border rounded-lg p-3 flex gap-4 text-sm">
        <div>
          <span className="text-text-secondary">Hari Ini: </span>
          <span className="text-text-primary font-medium">{todayOrders ?? 0} pesanan</span>
        </div>
        <div>
          <span className="text-text-secondary">Pending: </span>
          <span className="text-warning font-medium">{pendingOrders.length}</span>
        </div>
        <div>
          <span className="text-text-secondary">Dimasak: </span>
          <span className="text-info font-medium">{cookingOrders.length}</span>
        </div>
      </div>
    </div>
  );
}

function KitchenOrderCard({
  order,
  variant,
  onAction,
  actionLabel,
  onItemClick,
}: {
  order: Order;
  variant: 'pending' | 'cooking' | 'ready';
  onAction?: () => void;
  actionLabel?: string;
  onItemClick: (menuItemId: string) => void;
}) {
  const items = useLiveQuery(() => db.orderItems.where('orderId').equals(order.id).toArray(), [order.id]);
  const table = useLiveQuery(() => db.diningTables.get(order.tableId), [order.tableId]);
  const isLate = getElapsedMinutes(order.createdAt) >= KITCHEN_LATE_THRESHOLD_MINUTES;

  const borderColor =
    variant === 'pending' ? 'border-l-warning' :
    variant === 'cooking' ? 'border-l-info' :
    'border-l-success';

  return (
    <div className={`bg-surface border border-border ${isLate ? 'border-error' : ''} border-l-4 ${borderColor} rounded-lg p-3 space-y-2 ${variant === 'pending' ? 'animate-pulse-once' : ''}`}>
      <div className="flex items-center justify-between">
        <span className="font-bold text-text-primary text-lg">Meja {table?.number ?? '?'}</span>
        <ElapsedTimer startTime={order.createdAt} />
      </div>
      {isLate && (
        <Badge variant="error" size="sm">Terlambat</Badge>
      )}

      {/* Items */}
      <div className="space-y-1">
        {(items || []).map((item) => (
          <button
            key={item.id}
            onClick={() => onItemClick(item.menuItemId)}
            className="block text-sm text-text-primary hover:text-primary transition-colors text-left w-full"
          >
            {item.quantity}x {item.menuItemName}
            {item.isAdditional && <Badge variant="info" size="sm" className="ml-1">Tambahan</Badge>}
          </button>
        ))}
      </div>

      {/* Special Notes */}
      {order.specialNotes && (
        <div className="bg-warning/10 border border-warning/30 rounded px-2 py-1 text-sm text-warning">
          {order.specialNotes}
        </div>
      )}

      {/* Action */}
      {onAction && actionLabel && (
        <Button
          className="w-full"
          size="lg"
          variant={variant === 'pending' ? 'secondary' : 'primary'}
          onClick={onAction}
        >
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
