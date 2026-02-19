import React, { useState, useEffect } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/database';
import { generateUUID } from '@/utils/uuid';
import { nowISO } from '@/utils/date';
import { useUiStore } from '@/stores/uiStore';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Toggle } from '@/components/ui/Toggle';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { formatRupiah } from '@/utils/currency';
import { DiscountType, DiscountAppliedTo } from '@/types/enums';
import type { Settings, Discount, PaymentMethodConfig } from '@/types/entities';

const discountTypeOptions = [
  { value: DiscountType.Percentage, label: 'Persentase (%)' },
  { value: DiscountType.FixedAmount, label: 'Potongan Tetap (Rp)' },
];

export default function SettingsPage() {
  const addToast = useUiStore((s) => s.addToast);
  const settings = useLiveQuery(() => db.settings.toArray().then((s) => s[0]));
  const discounts = useLiveQuery(() => db.discounts.toArray());
  const paymentMethods = useLiveQuery(() => db.paymentMethodConfigs.toArray());

  // Settings form state
  const [ppnEnabled, setPpnEnabled] = useState(true);
  const [ppnRate, setPpnRate] = useState('11');
  const [restaurantName, setRestaurantName] = useState('');
  const [restaurantAddress, setRestaurantAddress] = useState('');
  const [receiptFooter, setReceiptFooter] = useState('');
  const [showPpnOnReceipt, setShowPpnOnReceipt] = useState(true);
  const [saving, setSaving] = useState(false);

  // Discount form
  const [discountFormOpen, setDiscountFormOpen] = useState(false);
  const [editingDiscount, setEditingDiscount] = useState<Discount | null>(null);
  const [discName, setDiscName] = useState('');
  const [discType, setDiscType] = useState(DiscountType.Percentage as string);
  const [discValue, setDiscValue] = useState('');

  // Init from settings
  useEffect(() => {
    if (settings) {
      setPpnEnabled(settings.ppnEnabled);
      setPpnRate(settings.ppnRate.toString());
      setRestaurantName(settings.restaurantName || '');
      setRestaurantAddress(settings.restaurantAddress || '');
      setReceiptFooter(settings.receiptFooter || '');
      setShowPpnOnReceipt(settings.showPpnOnReceipt);
    }
  }, [settings]);

  const handleSaveSettings = async () => {
    if (!settings) return;
    setSaving(true);
    try {
      await db.settings.update(settings.id, {
        ppnEnabled,
        ppnRate: parseInt(ppnRate) || 11,
        restaurantName: restaurantName || null,
        restaurantAddress: restaurantAddress || null,
        receiptFooter: receiptFooter || null,
        showPpnOnReceipt,
        updatedAt: nowISO(),
      });
      addToast({ type: 'success', message: 'Pengaturan berhasil disimpan' });
    } catch (err: any) {
      addToast({ type: 'error', message: err.message || 'Gagal menyimpan' });
    } finally {
      setSaving(false);
    }
  };

  const togglePaymentMethod = async (config: PaymentMethodConfig) => {
    await db.paymentMethodConfigs.update(config.id, {
      isEnabled: !config.isEnabled,
      updatedAt: nowISO(),
    });
  };

  // Discount CRUD
  const openDiscountForm = (d?: Discount) => {
    if (d) {
      setEditingDiscount(d);
      setDiscName(d.name);
      setDiscType(d.type);
      setDiscValue(d.value.toString());
    } else {
      setEditingDiscount(null);
      setDiscName('');
      setDiscType(DiscountType.Percentage);
      setDiscValue('');
    }
    setDiscountFormOpen(true);
  };

  const handleSaveDiscount = async () => {
    if (!discName || !discValue) return;
    const now = nowISO();

    try {
      if (editingDiscount) {
        await db.discounts.update(editingDiscount.id, {
          name: discName,
          type: discType as DiscountType,
          value: parseFloat(discValue) || 0,
          updatedAt: now,
        });
      } else {
        await db.discounts.add({
          id: generateUUID(),
          name: discName,
          type: discType as DiscountType,
          value: parseFloat(discValue) || 0,
          appliedTo: DiscountAppliedTo.WholeOrder,
          isActive: true,
          createdAt: now,
          updatedAt: now,
        });
      }
      setDiscountFormOpen(false);
      addToast({ type: 'success', message: 'Diskon berhasil disimpan' });
    } catch (err: any) {
      addToast({ type: 'error', message: err.message || 'Gagal menyimpan' });
    }
  };

  const toggleDiscount = async (d: Discount) => {
    await db.discounts.update(d.id, { isActive: !d.isActive, updatedAt: nowISO() });
  };

  const deleteDiscount = async (id: string) => {
    await db.discounts.delete(id);
    addToast({ type: 'success', message: 'Diskon dihapus' });
  };

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-text-primary">Pengaturan POS</h1>

      {/* Tax / PPN Settings */}
      <Card>
        <h3 className="font-semibold text-text-primary mb-4">Pajak (PPN)</h3>
        <div className="space-y-3">
          <Toggle checked={ppnEnabled} onChange={setPpnEnabled} label="PPN Aktif" />
          {ppnEnabled && (
            <div className="flex items-end gap-3">
              <Input label="Tarif PPN (%)" type="number" value={ppnRate} onChange={(e) => setPpnRate(e.target.value)} className="w-32" />
              <p className="text-sm text-text-secondary pb-2">
                Contoh: Subtotal Rp 100.000 + PPN {ppnRate}% = {formatRupiah(100000 + Math.round(100000 * (parseInt(ppnRate) || 0) / 100))}
              </p>
            </div>
          )}
          <Toggle checked={showPpnOnReceipt} onChange={setShowPpnOnReceipt} label="Tampilkan PPN di struk" />
        </div>
      </Card>

      {/* Payment Method Settings */}
      <Card>
        <h3 className="font-semibold text-text-primary mb-4">Metode Pembayaran</h3>
        <div className="space-y-3">
          {(paymentMethods || []).map((pm) => (
            <div key={pm.id} className="flex items-center justify-between py-2 border-b border-border/50">
              <div>
                <p className="text-sm text-text-primary font-medium">{pm.providerName}</p>
                <p className="text-xs text-text-secondary">{pm.methodType}</p>
              </div>
              <Toggle checked={pm.isEnabled} onChange={() => togglePaymentMethod(pm)} size="sm" />
            </div>
          ))}
        </div>
      </Card>

      {/* Discount / Promo Management */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-text-primary">Diskon / Promo</h3>
          <Button size="sm" onClick={() => openDiscountForm()} icon={<Plus className="w-3 h-3" />}>
            Tambah
          </Button>
        </div>
        {(discounts || []).length === 0 ? (
          <p className="text-sm text-text-secondary text-center py-4">Belum ada diskon</p>
        ) : (
          <div className="space-y-2">
            {(discounts || []).map((d) => (
              <div key={d.id} className="flex items-center justify-between py-2 border-b border-border/50">
                <div>
                  <p className="text-sm text-text-primary font-medium">{d.name}</p>
                  <p className="text-xs text-text-secondary">
                    {d.type === DiscountType.Percentage ? `${d.value}%` : formatRupiah(d.value)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={d.isActive ? 'success' : 'default'} size="sm">
                    {d.isActive ? 'Aktif' : 'Nonaktif'}
                  </Badge>
                  <Toggle checked={d.isActive} onChange={() => toggleDiscount(d)} size="sm" />
                  <Button size="sm" variant="ghost" onClick={() => openDiscountForm(d)}>Edit</Button>
                  <button onClick={() => deleteDiscount(d.id)} className="text-error p-1 hover:bg-error/10 rounded">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Restaurant Info */}
      <Card>
        <h3 className="font-semibold text-text-primary mb-4">Info Restoran</h3>
        <div className="space-y-3">
          <Input label="Nama Restoran" value={restaurantName} onChange={(e) => setRestaurantName(e.target.value)} placeholder="Nama yang tercetak di struk" />
          <Input label="Alamat" value={restaurantAddress} onChange={(e) => setRestaurantAddress(e.target.value)} placeholder="Alamat restoran (opsional)" />
        </div>
      </Card>

      {/* Receipt Settings */}
      <Card>
        <h3 className="font-semibold text-text-primary mb-4">Pengaturan Struk</h3>
        <Input label="Footer Struk" value={receiptFooter} onChange={(e) => setReceiptFooter(e.target.value)} placeholder="Terima kasih atas kunjungan Anda!" />
      </Card>

      {/* Save Button */}
      <Button className="w-full" size="lg" onClick={handleSaveSettings} loading={saving}>
        Simpan Pengaturan
      </Button>

      {/* Discount Form Modal */}
      <Modal open={discountFormOpen} onClose={() => setDiscountFormOpen(false)} title={editingDiscount ? 'Edit Diskon' : 'Tambah Diskon'} size="sm">
        <div className="space-y-4">
          <Input label="Nama Diskon" value={discName} onChange={(e) => setDiscName(e.target.value)} placeholder="Promo Weekday 10%" />
          <Select label="Tipe" options={discountTypeOptions} value={discType} onChange={setDiscType} />
          <Input label={discType === DiscountType.Percentage ? 'Nilai (%)' : 'Nilai (Rp)'} type="number" value={discValue} onChange={(e) => setDiscValue(e.target.value)} />
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" onClick={() => setDiscountFormOpen(false)}>Batal</Button>
            <Button onClick={handleSaveDiscount} disabled={!discName || !discValue}>Simpan</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
