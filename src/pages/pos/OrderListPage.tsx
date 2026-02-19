import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, ChevronRight } from 'lucide-react';
import { useActiveOrders } from '@/db/hooks';
import { useOrderStore } from '@/stores/orderStore';
import { orderService } from '@/services/orderService';
import { useAuth } from '@/hooks/useAuth';
import { useUiStore } from '@/stores/uiStore';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { ElapsedTimer } from '@/components/common/ElapsedTimer';
import { formatRupiah } from '@/utils/currency';
import { OrderStatus, VoidReason } from '@/types/enums';
import type { Order } from '@/types/entities';

const statusTabs = [
  { value: 'all', label: 'Semua' },
  { value: OrderStatus.Pending, label: 'Menunggu' },
  { value: OrderStatus.Cooking, label: 'Dimasak' },
  { value: OrderStatus.Ready, label: 'Siap' },
  { value: OrderStatus.Served, label: 'Disajikan' },
];

const statusBadgeMap: Record<string, { variant: 'warning' | 'info' | 'success' | 'primary' | 'default'; label: string }> = {
  [OrderStatus.Pending]: { variant: 'warning', label: 'Menunggu' },
  [OrderStatus.Cooking]: { variant: 'info', label: 'Dimasak' },
  [OrderStatus.Ready]: { variant: 'success', label: 'Siap' },
  [OrderStatus.Served]: { variant: 'primary', label: 'Disajikan' },
};

const cancelReasons = [
  { value: VoidReason.CustomerBatal, label: 'Customer batal' },
  { value: VoidReason.SalahInput, label: 'Salah input' },
  { value: VoidReason.ItemHabis, label: 'Item habis' },
  { value: VoidReason.Lainnya, label: 'Lainnya' },
];

export default function OrderListPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const addToast = useUiStore((s) => s.addToast);
  const orders = useActiveOrders();
  const { kitchenReadyNotifications, removeKitchenReady } = useOrderStore();

  const [activeTab, setActiveTab] = useState('all');
  const [cancelOrderId, setCancelOrderId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  const filteredOrders = (orders || []).filter((o) => {
    if (activeTab === 'all') return true;
    return o.status === activeTab;
  });

  const handleServed = async (orderId: string) => {
    try {
      await orderService.updateStatus(orderId, OrderStatus.Served);
      removeKitchenReady(orderId);
      addToast({ type: 'success', message: 'Pesanan sudah diantar' });
    } catch {
      addToast({ type: 'error', message: 'Gagal mengubah status' });
    }
  };

  const handleCancel = async () => {
    if (!cancelOrderId || !cancelReason || !user) return;
    try {
      await orderService.cancelOrder(cancelOrderId, cancelReason, user.id);
      setCancelOrderId(null);
      setCancelReason('');
      addToast({ type: 'success', message: 'Pesanan dibatalkan' });
    } catch {
      addToast({ type: 'error', message: 'Gagal membatalkan pesanan' });
    }
  };

  return (
    <div className="space-y-4">
      {/* Kitchen Ready Notifications */}
      {kitchenReadyNotifications.length > 0 && (
        <div className="space-y-2">
          {kitchenReadyNotifications.map((notif) => (
            <div
              key={notif.orderId}
              className="bg-success/10 border border-success/30 rounded-lg p-3 flex items-center justify-between"
            >
              <div>
                <p className="text-sm font-medium text-success">
                  Meja {notif.tableNumber} - Pesanan Siap!
                </p>
                <p className="text-xs text-text-secondary mt-0.5">
                  {notif.items.map((i) => `${i.name} x${i.quantity}`).join(', ')}
                </p>
              </div>
              <Button size="sm" onClick={() => handleServed(notif.orderId)}>
                Sudah Diantar
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex gap-1 overflow-x-auto pb-1">
        {statusTabs.map((tab) => (
          <button
            key={tab.value}
            onClick={() => setActiveTab(tab.value)}
            className={`px-3 py-1.5 rounded text-sm font-medium whitespace-nowrap transition-colors ${
              activeTab === tab.value
                ? 'bg-primary text-white'
                : 'bg-surface-elevated text-text-secondary hover:text-text-primary'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Order List */}
      {filteredOrders.length === 0 ? (
        <div className="text-center py-12 text-text-secondary">
          <p>Belum ada pesanan aktif</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              onPay={() => navigate(`/pos/orders/${order.id}/pay`)}
              onAddItems={() => navigate(`/pos/orders/${order.id}/add`)}
              onCancel={() => setCancelOrderId(order.id)}
            />
          ))}
        </div>
      )}

      {/* FAB - New Order */}
      <button
        onClick={() => navigate('/pos/orders/new')}
        className="fixed bottom-20 right-4 w-14 h-14 bg-gradient-primary rounded-full shadow-lg flex items-center justify-center text-white hover:opacity-90 transition-opacity z-10"
      >
        <Plus className="w-6 h-6" />
      </button>

      {/* Cancel Order Modal */}
      <Modal
        open={!!cancelOrderId}
        onClose={() => { setCancelOrderId(null); setCancelReason(''); }}
        title="Batalkan Pesanan"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-text-secondary">
            Pilih alasan pembatalan pesanan:
          </p>
          <Select
            options={cancelReasons}
            value={cancelReason}
            onChange={(v) => setCancelReason(v)}
            placeholder="Pilih alasan..."
          />
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" onClick={() => { setCancelOrderId(null); setCancelReason(''); }}>
              Batal
            </Button>
            <Button variant="danger" onClick={handleCancel} disabled={!cancelReason}>
              Batalkan Pesanan
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function OrderCard({
  order,
  onPay,
  onAddItems,
  onCancel,
}: {
  order: Order;
  onPay: () => void;
  onAddItems: () => void;
  onCancel: () => void;
}) {
  const badge = statusBadgeMap[order.status];

  return (
    <div className={`bg-surface border rounded-lg p-4 space-y-3 ${
      order.status === OrderStatus.Ready ? 'border-success' :
      order.status === OrderStatus.Cooking ? 'border-info' :
      order.status === OrderStatus.Pending ? 'border-warning' :
      'border-border'
    }`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-text-primary">{order.orderNumber}</span>
          {badge && <Badge variant={badge.variant} size="sm">{badge.label}</Badge>}
        </div>
        <ElapsedTimer startTime={order.createdAt} />
      </div>

      <div className="flex items-center justify-between">
        <span className="text-lg font-bold text-text-primary">{formatRupiah(order.subtotal)}</span>
      </div>

      <div className="flex gap-2 flex-wrap">
        {(order.status === OrderStatus.Pending || order.status === OrderStatus.Cooking) && (
          <Button size="sm" variant="secondary" onClick={onAddItems}>
            Tambah Item
          </Button>
        )}
        {(order.status === OrderStatus.Served || order.status === OrderStatus.Ready) && (
          <Button size="sm" onClick={onPay}>
            Bayar <ChevronRight className="w-4 h-4" />
          </Button>
        )}
        {(order.status === OrderStatus.Pending || order.status === OrderStatus.Cooking) && (
          <Button size="sm" variant="ghost" onClick={onCancel}>
            Batalkan
          </Button>
        )}
      </div>
    </div>
  );
}
