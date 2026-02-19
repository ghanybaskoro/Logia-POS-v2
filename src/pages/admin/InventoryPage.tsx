import React, { useState, useMemo } from 'react';
import { Plus } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/database';
import { inventoryService } from '@/services/inventoryService';
import { useAuth } from '@/hooks/useAuth';
import { useUiStore } from '@/stores/uiStore';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { SearchBar } from '@/components/common/SearchBar';
import { formatDate } from '@/utils/date';
import type { InventoryItem, StockMovement } from '@/types/entities';

export default function InventoryPage() {
  const { user } = useAuth();
  const addToast = useUiStore((s) => s.addToast);
  const inventoryItems = useLiveQuery(() => db.inventoryItems.toArray());

  const [search, setSearch] = useState('');
  const [filterLow, setFilterLow] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [restockOpen, setRestockOpen] = useState(false);
  const [restockItemId, setRestockItemId] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyItemId, setHistoryItemId] = useState<string | null>(null);
  const [movements, setMovements] = useState<StockMovement[]>([]);

  // Form state
  const [formName, setFormName] = useState('');
  const [formUnit, setFormUnit] = useState('');
  const [formQty, setFormQty] = useState('');
  const [formThreshold, setFormThreshold] = useState('');
  const [restockQty, setRestockQty] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    let items = inventoryItems || [];
    if (filterLow) {
      items = items.filter((i) => i.minimumThreshold !== null && i.quantity <= i.minimumThreshold);
    }
    if (search) {
      const q = search.toLowerCase();
      items = items.filter((i) => i.name.toLowerCase().includes(q));
    }
    return items;
  }, [inventoryItems, filterLow, search]);

  const getStockStatus = (item: InventoryItem): { variant: 'success' | 'warning' | 'error'; label: string } => {
    if (item.quantity <= 0) return { variant: 'error', label: 'Habis' };
    if (item.minimumThreshold !== null && item.quantity <= item.minimumThreshold) return { variant: 'warning', label: 'Rendah' };
    return { variant: 'success', label: 'OK' };
  };

  const openForm = (item?: InventoryItem) => {
    if (item) {
      setEditingItem(item);
      setFormName(item.name);
      setFormUnit(item.unit);
      setFormQty(item.quantity.toString());
      setFormThreshold(item.minimumThreshold?.toString() || '');
    } else {
      setEditingItem(null);
      setFormName('');
      setFormUnit('');
      setFormQty('');
      setFormThreshold('');
    }
    setFormOpen(true);
  };

  const handleSave = async () => {
    if (!formName || !formUnit) return;
    setSaving(true);
    try {
      if (editingItem) {
        await inventoryService.updateItem(editingItem.id, {
          name: formName,
          unit: formUnit,
          minimumThreshold: formThreshold ? parseInt(formThreshold) : null,
        });
        addToast({ type: 'success', message: 'Item diperbarui' });
      } else {
        await inventoryService.createItem({
          name: formName,
          quantity: parseInt(formQty) || 0,
          unit: formUnit,
          minimumThreshold: formThreshold ? parseInt(formThreshold) : undefined,
        });
        addToast({ type: 'success', message: 'Item ditambahkan' });
      }
      setFormOpen(false);
    } catch (err: any) {
      addToast({ type: 'error', message: err.message || 'Gagal menyimpan' });
    } finally {
      setSaving(false);
    }
  };

  const handleRestock = async () => {
    if (!restockItemId || !restockQty || !user) return;
    setSaving(true);
    try {
      await inventoryService.restock(restockItemId, parseInt(restockQty), user.id);
      addToast({ type: 'success', message: 'Stok berhasil ditambah' });
      setRestockOpen(false);
      setRestockQty('');
    } catch (err: any) {
      addToast({ type: 'error', message: err.message || 'Gagal restock' });
    } finally {
      setSaving(false);
    }
  };

  const openHistory = async (itemId: string) => {
    const mvts = await inventoryService.getMovements(itemId);
    setMovements(mvts);
    setHistoryItemId(itemId);
    setHistoryOpen(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await inventoryService.deleteItem(id);
      addToast({ type: 'success', message: 'Item dihapus' });
    } catch {
      addToast({ type: 'error', message: 'Gagal menghapus' });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <SearchBar value={search} onChange={setSearch} placeholder="Cari item..." className="flex-1 min-w-[200px]" />
        <button
          onClick={() => setFilterLow(!filterLow)}
          className={`px-3 py-2 rounded text-sm transition-colors ${filterLow ? 'bg-warning/15 text-warning border border-warning/30' : 'bg-surface-elevated text-text-secondary border border-border'}`}
        >
          Stok Rendah
        </button>
        <Button onClick={() => openForm()} icon={<Plus className="w-4 h-4" />}>Tambah Item</Button>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-12 text-text-secondary">Belum ada item inventori</div>
      ) : (
        <div className="bg-surface border border-border rounded-lg overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-text-secondary border-b border-border">
                <th className="text-left px-4 py-3">Nama</th>
                <th className="text-right px-4 py-3">Stok</th>
                <th className="text-left px-4 py-3">Satuan</th>
                <th className="text-right px-4 py-3">Min.</th>
                <th className="text-center px-4 py-3">Status</th>
                <th className="text-right px-4 py-3">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => {
                const status = getStockStatus(item);
                return (
                  <tr key={item.id} className="border-b border-border/50 hover:bg-surface-elevated/50">
                    <td className="px-4 py-3 text-text-primary font-medium">{item.name}</td>
                    <td className="px-4 py-3 text-right text-text-primary">{item.quantity}</td>
                    <td className="px-4 py-3 text-text-secondary">{item.unit}</td>
                    <td className="px-4 py-3 text-right text-text-secondary">{item.minimumThreshold ?? '-'}</td>
                    <td className="px-4 py-3 text-center">
                      <Badge variant={status.variant} size="sm">{status.label}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex gap-1 justify-end">
                        <Button size="sm" variant="ghost" onClick={() => { setRestockItemId(item.id); setRestockOpen(true); }}>Restock</Button>
                        <Button size="sm" variant="ghost" onClick={() => openHistory(item.id)}>Riwayat</Button>
                        <Button size="sm" variant="ghost" onClick={() => openForm(item)}>Edit</Button>
                        <Button size="sm" variant="ghost" onClick={() => handleDelete(item.id)}>Hapus</Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editingItem ? 'Edit Item' : 'Tambah Item'} size="sm">
        <div className="space-y-4">
          <Input label="Nama" value={formName} onChange={(e) => setFormName(e.target.value)} />
          <Input label="Satuan" value={formUnit} onChange={(e) => setFormUnit(e.target.value)} placeholder="kg, liter, pcs..." />
          {!editingItem && <Input label="Stok Awal" type="number" value={formQty} onChange={(e) => setFormQty(e.target.value)} />}
          <Input label="Batas Minimum" type="number" value={formThreshold} onChange={(e) => setFormThreshold(e.target.value)} placeholder="Opsional" />
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" onClick={() => setFormOpen(false)}>Batal</Button>
            <Button onClick={handleSave} loading={saving} disabled={!formName || !formUnit}>Simpan</Button>
          </div>
        </div>
      </Modal>

      {/* Restock Modal */}
      <Modal open={restockOpen} onClose={() => setRestockOpen(false)} title="Restock" size="sm">
        <div className="space-y-4">
          <Input label="Jumlah Restock" type="number" value={restockQty} onChange={(e) => setRestockQty(e.target.value)} autoFocus />
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" onClick={() => setRestockOpen(false)}>Batal</Button>
            <Button onClick={handleRestock} loading={saving} disabled={!restockQty}>Tambah Stok</Button>
          </div>
        </div>
      </Modal>

      {/* Movement History */}
      <Modal open={historyOpen} onClose={() => setHistoryOpen(false)} title="Riwayat Pergerakan Stok" size="lg">
        {movements.length === 0 ? (
          <p className="text-sm text-text-secondary text-center py-4">Belum ada riwayat</p>
        ) : (
          <div className="max-h-96 overflow-y-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-text-secondary border-b border-border">
                  <th className="text-left py-2">Tanggal</th>
                  <th className="text-left py-2">Tipe</th>
                  <th className="text-right py-2">Perubahan</th>
                  <th className="text-left py-2">Alasan</th>
                </tr>
              </thead>
              <tbody>
                {movements.map((m) => (
                  <tr key={m.id} className="border-b border-border/50">
                    <td className="py-2 text-text-secondary">{formatDate(m.createdAt)}</td>
                    <td className="py-2">
                      <Badge variant={m.type === 'restock' ? 'success' : m.type === 'auto_deduction' ? 'warning' : 'info'} size="sm">
                        {m.type === 'auto_deduction' ? 'Otomatis' : m.type === 'restock' ? 'Restock' : 'Penyesuaian'}
                      </Badge>
                    </td>
                    <td className={`py-2 text-right font-medium ${m.quantityChange > 0 ? 'text-success' : 'text-error'}`}>
                      {m.quantityChange > 0 ? '+' : ''}{m.quantityChange}
                    </td>
                    <td className="py-2 text-text-secondary">{m.reason || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </div>
  );
}
