import React, { useState, useMemo } from 'react';
import { Plus } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/database';
import { generateUUID } from '@/utils/uuid';
import { nowISO } from '@/utils/date';
import { useUiStore } from '@/stores/uiStore';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Modal } from '@/components/ui/Modal';
import { Toggle } from '@/components/ui/Toggle';
import { Badge } from '@/components/ui/Badge';
import { SearchBar } from '@/components/common/SearchBar';
import { formatRupiah } from '@/utils/currency';
import type { MenuItem, Category } from '@/types/entities';

export default function MenuManagementPage() {
  const addToast = useUiStore((s) => s.addToast);
  const menuItems = useLiveQuery(() => db.menuItems.toArray());
  const categories = useLiveQuery(() => db.categories.toArray());

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);

  // Form state
  const [formName, setFormName] = useState('');
  const [formPrice, setFormPrice] = useState('');
  const [formCategory, setFormCategory] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formAvailable, setFormAvailable] = useState(true);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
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

  const categoryOptions = [
    { value: 'all', label: 'Semua Kategori' },
    ...(categories || []).map((c) => ({ value: c.id, label: c.name })),
  ];

  const formCategoryOptions = (categories || []).map((c) => ({ value: c.id, label: c.name }));

  const openForm = (item?: MenuItem) => {
    if (item) {
      setEditingItem(item);
      setFormName(item.name);
      setFormPrice(item.price.toString());
      setFormCategory(item.categoryId);
      setFormDescription(item.description || '');
      setFormAvailable(item.isAvailable);
    } else {
      setEditingItem(null);
      setFormName('');
      setFormPrice('');
      setFormCategory('');
      setFormDescription('');
      setFormAvailable(true);
    }
    setFormOpen(true);
  };

  const handleSave = async () => {
    if (!formName || !formPrice) return;
    setSaving(true);
    const now = nowISO();

    try {
      if (editingItem) {
        await db.menuItems.update(editingItem.id, {
          name: formName,
          price: parseInt(formPrice) || 0,
          categoryId: formCategory || editingItem.categoryId,
          description: formDescription || null,
          isAvailable: formAvailable,
          updatedAt: now,
        });
        addToast({ type: 'success', message: 'Menu berhasil diperbarui' });
      } else {
        await db.menuItems.add({
          id: generateUUID(),
          name: formName,
          price: parseInt(formPrice) || 0,
          categoryId: formCategory,
          description: formDescription || null,
          isAvailable: formAvailable,
          imageUrl: null,
          createdAt: now,
          updatedAt: now,
        });
        addToast({ type: 'success', message: 'Menu berhasil ditambahkan' });
      }
      setFormOpen(false);
    } catch (err: any) {
      addToast({ type: 'error', message: err.message || 'Gagal menyimpan' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await db.menuItems.delete(id);
      addToast({ type: 'success', message: 'Menu berhasil dihapus' });
    } catch {
      addToast({ type: 'error', message: 'Gagal menghapus menu' });
    }
  };

  const handleToggleAvailability = async (item: MenuItem) => {
    await db.menuItems.update(item.id, {
      isAvailable: !item.isAvailable,
      updatedAt: nowISO(),
    });
  };

  const getCategoryName = (categoryId: string) => {
    return (categories || []).find((c) => c.id === categoryId)?.name || '-';
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center gap-3 flex-wrap">
        <SearchBar value={search} onChange={setSearch} placeholder="Cari menu..." className="flex-1 min-w-[200px]" />
        <Select
          options={categoryOptions}
          value={categoryFilter}
          onChange={setCategoryFilter}
          className="w-44"
        />
        <Button onClick={() => openForm()} icon={<Plus className="w-4 h-4" />}>
          Tambah Menu
        </Button>
      </div>

      {/* Menu Table */}
      {filtered.length === 0 ? (
        <div className="text-center py-12 text-text-secondary">
          <p>Belum ada menu</p>
        </div>
      ) : (
        <div className="bg-surface border border-border rounded-lg overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-text-secondary border-b border-border">
                <th className="text-left px-4 py-3">Nama</th>
                <th className="text-left px-4 py-3">Kategori</th>
                <th className="text-right px-4 py-3">Harga</th>
                <th className="text-center px-4 py-3">Tersedia</th>
                <th className="text-right px-4 py-3">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.id} className="border-b border-border/50 hover:bg-surface-elevated/50">
                  <td className="px-4 py-3 text-text-primary font-medium">{item.name}</td>
                  <td className="px-4 py-3 text-text-secondary">{getCategoryName(item.categoryId)}</td>
                  <td className="px-4 py-3 text-right text-text-primary">{formatRupiah(item.price)}</td>
                  <td className="px-4 py-3 text-center">
                    <Toggle
                      checked={item.isAvailable}
                      onChange={() => handleToggleAvailability(item)}
                      size="sm"
                    />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex gap-1 justify-end">
                      <Button size="sm" variant="ghost" onClick={() => openForm(item)}>Edit</Button>
                      <Button size="sm" variant="ghost" onClick={() => handleDelete(item.id)}>Hapus</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Form Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingItem ? 'Edit Menu' : 'Tambah Menu'}
        size="md"
      >
        <div className="space-y-4">
          <Input label="Nama" value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="Nama menu" />
          <Input label="Harga" type="number" value={formPrice} onChange={(e) => setFormPrice(e.target.value)} placeholder="0" />
          <Select label="Kategori" options={formCategoryOptions} value={formCategory} onChange={setFormCategory} placeholder="Pilih kategori..." />
          <Input label="Deskripsi" value={formDescription} onChange={(e) => setFormDescription(e.target.value)} placeholder="Deskripsi (opsional)" />
          <Toggle checked={formAvailable} onChange={setFormAvailable} label="Tersedia" />
          <div className="flex gap-2 justify-end pt-2">
            <Button variant="ghost" onClick={() => setFormOpen(false)}>Batal</Button>
            <Button onClick={handleSave} loading={saving} disabled={!formName || !formPrice}>Simpan</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
