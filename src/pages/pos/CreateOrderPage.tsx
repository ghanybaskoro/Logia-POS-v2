import React, { useState, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Minus, Plus, ShoppingCart, ChevronUp, ChevronDown } from 'lucide-react';
import { useAvailableMenuItems, useCategories, useTables, useOrderItems, useDiscounts } from '@/db/hooks';
import { useAuth } from '@/hooks/useAuth';
import { useUiStore } from '@/stores/uiStore';
import { orderService } from '@/services/orderService';
import { Button } from '@/components/ui/Button';
import { SearchBar } from '@/components/common/SearchBar';
import { Badge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/Select';
import { formatRupiah } from '@/utils/currency';
import { calculateDiscountAmount } from '@/utils/currency';
import { DEBOUNCE_SEARCH_MS } from '@/config/constants';
import type { MenuItem, Discount } from '@/types/entities';
import { DiscountType } from '@/types/enums';

interface CartItem {
  menuItemId: string;
  menuItemName: string;
  quantity: number;
  unitPrice: number;
  specialNotes?: string;
}

export default function CreateOrderPage() {
  const navigate = useNavigate();
  const { orderId } = useParams<{ orderId: string }>();
  const { user } = useAuth();
  const addToast = useUiStore((s) => s.addToast);

  const menuItems = useAvailableMenuItems();
  const categories = useCategories();
  const tables = useTables();
  const existingItems = useOrderItems(orderId || '');
  const discounts = useDiscounts();

  const isAddMode = !!orderId;

  const [selectedTableId, setSelectedTableId] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const [appliedDiscount, setAppliedDiscount] = useState<Discount | null>(null);

  const activeDiscounts = useMemo(
    () => (discounts || []).filter((d) => d.isActive),
    [discounts],
  );

  const filteredMenuItems = useMemo(() => {
    let items = menuItems || [];
    if (categoryFilter !== 'all') {
      items = items.filter((i) => i.categoryId === categoryFilter);
    }
    if (search) {
      const q = search.toLowerCase();
      items = items.filter((i) => i.name.toLowerCase().includes(q));
    }
    return items;
  }, [menuItems, categoryFilter, search]);

  const cartSubtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const discountAmount = appliedDiscount
    ? calculateDiscountAmount(cartSubtotal, appliedDiscount.type as any, appliedDiscount.value)
    : 0;

  const addToCart = (item: MenuItem) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.menuItemId === item.id);
      if (existing) {
        return prev.map((c) =>
          c.menuItemId === item.id ? { ...c, quantity: c.quantity + 1 } : c,
        );
      }
      return [...prev, { menuItemId: item.id, menuItemName: item.name, quantity: 1, unitPrice: item.price }];
    });
  };

  const updateQty = (menuItemId: string, delta: number) => {
    setCart((prev) => {
      const updated = prev.map((c) => {
        if (c.menuItemId !== menuItemId) return c;
        const newQty = c.quantity + delta;
        return newQty <= 0 ? null : { ...c, quantity: newQty };
      }).filter(Boolean) as CartItem[];
      return updated;
    });
  };

  const handleSubmit = async () => {
    if (!user) return;
    if (cart.length === 0) return;
    setSubmitting(true);

    try {
      if (isAddMode && orderId) {
        await orderService.addItemsToOrder(orderId, cart);
        addToast({ type: 'success', message: 'Item tambahan berhasil ditambahkan' });
      } else {
        if (!selectedTableId) {
          addToast({ type: 'error', message: 'Pilih meja terlebih dahulu' });
          setSubmitting(false);
          return;
        }
        await orderService.createOrder(
          selectedTableId,
          user.id,
          cart,
          notes || undefined,
          appliedDiscount?.id,
          discountAmount,
        );
        addToast({ type: 'success', message: 'Pesanan berhasil dibuat' });
      }
      navigate('/pos/orders');
    } catch (err: any) {
      addToast({ type: 'error', message: err.message || 'Gagal menyimpan pesanan' });
    } finally {
      setSubmitting(false);
    }
  };

  const tableOptions = (tables || []).map((t) => ({
    value: t.id,
    label: `Meja ${t.number}${t.activeOrderId ? ' (Terisi)' : ''}`,
  }));

  const categoryOptions = [
    { value: 'all', label: 'Semua Kategori' },
    ...(categories || []).map((c) => ({ value: c.id, label: c.name })),
  ];

  return (
    <div className="flex flex-col lg:flex-row gap-4 h-[calc(100vh-8rem)]">
      {/* Left: Menu Browser */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <div className="mb-3">
          <h2 className="text-lg font-semibold text-text-primary">
            {isAddMode ? `Tambah Pesanan` : 'Pesanan Baru'}
          </h2>
        </div>

        {/* Table Selector (only for new orders) */}
        {!isAddMode && (
          <div className="mb-3">
            <Select
              options={tableOptions}
              value={selectedTableId}
              onChange={setSelectedTableId}
              placeholder="Pilih meja..."
            />
          </div>
        )}

        {/* Promo Banner */}
        {activeDiscounts.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-2 mb-3">
            {activeDiscounts.map((d) => (
              <button
                key={d.id}
                onClick={() => setAppliedDiscount(appliedDiscount?.id === d.id ? null : d)}
                className={`flex-shrink-0 px-3 py-2 rounded border text-sm transition-colors ${
                  appliedDiscount?.id === d.id
                    ? 'bg-primary/15 border-primary text-primary'
                    : 'bg-surface-elevated border-dashed border-primary/50 text-text-secondary hover:text-text-primary'
                }`}
              >
                {d.name} ({d.type === DiscountType.Percentage ? `${d.value}%` : formatRupiah(d.value)})
              </button>
            ))}
          </div>
        )}

        {/* Search & Filter */}
        <div className="flex gap-2 mb-3">
          <SearchBar value={search} onChange={setSearch} placeholder="Cari menu..." className="flex-1" />
          <Select
            options={categoryOptions}
            value={categoryFilter}
            onChange={setCategoryFilter}
            className="w-40"
          />
        </div>

        {/* Existing Items (add mode) */}
        {isAddMode && existingItems && existingItems.length > 0 && (
          <details className="mb-3 bg-surface-elevated rounded border border-border">
            <summary className="px-3 py-2 text-sm text-text-secondary cursor-pointer">
              Pesanan Sebelumnya ({existingItems.length} item)
            </summary>
            <div className="px-3 pb-2 space-y-1">
              {existingItems.map((i) => (
                <div key={i.id} className="text-sm text-text-secondary flex justify-between">
                  <span>{i.menuItemName} x{i.quantity}</span>
                  <span>{formatRupiah(i.lineTotal)}</span>
                </div>
              ))}
            </div>
          </details>
        )}

        {/* Menu Grid */}
        <div className="flex-1 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-2 content-start">
          {(filteredMenuItems || []).map((item) => {
            const inCart = cart.find((c) => c.menuItemId === item.id);
            return (
              <button
                key={item.id}
                onClick={() => addToCart(item)}
                className={`relative bg-surface border rounded-lg p-3 text-left transition-all hover:shadow-md ${
                  inCart ? 'border-primary bg-surface-elevated' : 'border-border'
                }`}
              >
                {inCart && (
                  <span className="absolute -top-2 -right-2 w-6 h-6 bg-primary text-white text-xs rounded-full flex items-center justify-center font-bold">
                    {inCart.quantity}
                  </span>
                )}
                <p className="text-sm font-medium text-text-primary line-clamp-2">{item.name}</p>
                <p className="text-sm text-primary font-semibold mt-1">{formatRupiah(item.price)}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Order Summary (Desktop) */}
      <div className="hidden lg:flex flex-col w-80 bg-surface border border-border rounded-lg">
        <div className="p-4 border-b border-border">
          <h3 className="font-semibold text-text-primary flex items-center gap-2">
            <ShoppingCart className="w-4 h-4" />
            Ringkasan ({cart.length} item)
          </h3>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {cart.map((item) => (
            <div key={item.menuItemId} className="flex items-center justify-between text-sm">
              <div className="flex-1 min-w-0">
                <p className="text-text-primary truncate">{item.menuItemName}</p>
                <p className="text-text-secondary">{formatRupiah(item.unitPrice)}</p>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => updateQty(item.menuItemId, -1)} className="w-7 h-7 rounded bg-surface-elevated flex items-center justify-center text-text-secondary hover:text-text-primary">
                  <Minus className="w-3 h-3" />
                </button>
                <span className="w-8 text-center text-text-primary font-medium">{item.quantity}</span>
                <button onClick={() => updateQty(item.menuItemId, 1)} className="w-7 h-7 rounded bg-surface-elevated flex items-center justify-center text-text-secondary hover:text-text-primary">
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
        <div className="p-4 border-t border-border space-y-2">
          {!isAddMode && (
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Catatan khusus..."
              className="w-full bg-surface-elevated border border-border rounded px-3 py-2 text-sm text-text-primary placeholder:text-text-secondary resize-none h-16 focus:outline-none focus:border-primary"
            />
          )}
          <div className="flex justify-between text-sm">
            <span className="text-text-secondary">Subtotal</span>
            <span className="text-text-primary font-medium">{formatRupiah(cartSubtotal)}</span>
          </div>
          {discountAmount > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-success">Diskon</span>
              <span className="text-success">-{formatRupiah(discountAmount)}</span>
            </div>
          )}
          <Button className="w-full" onClick={handleSubmit} loading={submitting} disabled={cart.length === 0}>
            {isAddMode ? 'Tambah Item' : 'Kirim Pesanan'}
          </Button>
        </div>
      </div>

      {/* Mobile: Bottom Sheet */}
      <div className="lg:hidden fixed bottom-16 left-0 right-0 z-10">
        {cart.length > 0 && (
          <div className="bg-surface border-t border-border shadow-lg">
            <button
              onClick={() => setMobileCartOpen(!mobileCartOpen)}
              className="w-full px-4 py-3 flex items-center justify-between"
            >
              <span className="text-sm font-medium text-text-primary">
                {cart.reduce((s, i) => s + i.quantity, 0)} item | {formatRupiah(cartSubtotal - discountAmount)}
              </span>
              {mobileCartOpen ? <ChevronDown className="w-4 h-4 text-text-secondary" /> : <ChevronUp className="w-4 h-4 text-text-secondary" />}
            </button>
            {mobileCartOpen && (
              <div className="px-4 pb-3 space-y-2 max-h-60 overflow-y-auto">
                {cart.map((item) => (
                  <div key={item.menuItemId} className="flex items-center justify-between text-sm">
                    <span className="text-text-primary truncate flex-1">{item.menuItemName}</span>
                    <div className="flex items-center gap-1">
                      <button onClick={() => updateQty(item.menuItemId, -1)} className="w-6 h-6 rounded bg-surface-elevated flex items-center justify-center">
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-6 text-center">{item.quantity}</span>
                      <button onClick={() => updateQty(item.menuItemId, 1)} className="w-6 h-6 rounded bg-surface-elevated flex items-center justify-center">
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="px-4 pb-3">
              <Button className="w-full" onClick={handleSubmit} loading={submitting}>
                {isAddMode ? 'Tambah Item' : 'Kirim Pesanan'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
