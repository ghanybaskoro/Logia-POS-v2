import React, { useState } from 'react';
import { ArrowLeft, Plus, Trash2, GripVertical } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/database';
import { generateUUID } from '@/utils/uuid';
import { nowISO } from '@/utils/date';
import { useUiStore } from '@/stores/uiStore';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { SearchBar } from '@/components/common/SearchBar';
import { DifficultyLevel } from '@/types/enums';
import type { Recipe, RecipeIngredient, RecipeStep } from '@/types/entities';

const difficultyOptions = [
  { value: DifficultyLevel.Easy, label: 'Mudah' },
  { value: DifficultyLevel.Medium, label: 'Sedang' },
  { value: DifficultyLevel.Hard, label: 'Sulit' },
];

export default function RecipeManagementPage() {
  const addToast = useUiStore((s) => s.addToast);
  const recipes = useLiveQuery(() => db.recipes.toArray());
  const menuItems = useLiveQuery(() => db.menuItems.toArray());
  const inventoryItems = useLiveQuery(() => db.inventoryItems.toArray());

  const [search, setSearch] = useState('');
  const [viewingRecipeId, setViewingRecipeId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);

  // Form state
  const [formMenuItemId, setFormMenuItemId] = useState('');
  const [formCookingTime, setFormCookingTime] = useState('');
  const [formDifficulty, setFormDifficulty] = useState(DifficultyLevel.Easy as string);
  const [formNotes, setFormNotes] = useState('');
  const [formIngredients, setFormIngredients] = useState<Array<{ name: string; quantity: string; unit: string; inventoryItemId: string }>>([]);
  const [formSteps, setFormSteps] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  // View mode data
  const viewRecipe = useLiveQuery(() => viewingRecipeId ? db.recipes.get(viewingRecipeId) : undefined, [viewingRecipeId]);
  const viewIngredients = useLiveQuery(() => viewingRecipeId ? db.recipeIngredients.where('recipeId').equals(viewingRecipeId).toArray() : [], [viewingRecipeId]);
  const viewSteps = useLiveQuery(() => viewingRecipeId ? db.recipeSteps.where('recipeId').equals(viewingRecipeId).sortBy('stepNumber') : [], [viewingRecipeId]);

  const getMenuItemName = (menuItemId: string) => (menuItems || []).find((m) => m.id === menuItemId)?.name || '-';
  const menuItemOptions = (menuItems || []).map((m) => ({ value: m.id, label: m.name }));
  const inventoryOptions = [
    { value: '', label: 'Tidak terhubung' },
    ...(inventoryItems || []).map((i) => ({ value: i.id, label: `${i.name} (${i.unit})` })),
  ];

  const filtered = (recipes || []).filter((r) => {
    if (!search) return true;
    const name = getMenuItemName(r.menuItemId);
    return name.toLowerCase().includes(search.toLowerCase());
  });

  const openEditor = async (recipe?: Recipe) => {
    if (recipe) {
      setEditingRecipe(recipe);
      setFormMenuItemId(recipe.menuItemId);
      setFormCookingTime(recipe.cookingTime?.toString() || '');
      setFormDifficulty(recipe.difficultyLevel);
      setFormNotes(recipe.notes || '');

      const ings = await db.recipeIngredients.where('recipeId').equals(recipe.id).toArray();
      setFormIngredients(ings.map((i) => ({ name: i.name, quantity: i.quantity.toString(), unit: i.unit, inventoryItemId: i.inventoryItemId || '' })));

      const steps = await db.recipeSteps.where('recipeId').equals(recipe.id).sortBy('stepNumber');
      setFormSteps(steps.map((s) => s.instruction));
    } else {
      setEditingRecipe(null);
      setFormMenuItemId('');
      setFormCookingTime('');
      setFormDifficulty(DifficultyLevel.Easy);
      setFormNotes('');
      setFormIngredients([]);
      setFormSteps([]);
    }
    setFormOpen(true);
  };

  const handleSave = async () => {
    if (!formMenuItemId) return;
    setSaving(true);
    const now = nowISO();

    try {
      const recipeId = editingRecipe?.id || generateUUID();

      const recipeData: Recipe = {
        id: recipeId,
        menuItemId: formMenuItemId,
        cookingTime: parseInt(formCookingTime) || null,
        difficultyLevel: formDifficulty as DifficultyLevel,
        notes: formNotes || null,
        createdAt: editingRecipe?.createdAt || now,
        updatedAt: now,
      };

      await db.transaction('rw', [db.recipes, db.recipeIngredients, db.recipeSteps], async () => {
        if (editingRecipe) {
          await db.recipes.update(recipeId, recipeData);
          // Remove old ingredients and steps
          await db.recipeIngredients.where('recipeId').equals(recipeId).delete();
          await db.recipeSteps.where('recipeId').equals(recipeId).delete();
        } else {
          await db.recipes.add(recipeData);
        }

        // Add ingredients
        for (const ing of formIngredients) {
          if (!ing.name) continue;
          await db.recipeIngredients.add({
            id: generateUUID(),
            recipeId,
            inventoryItemId: ing.inventoryItemId || null,
            name: ing.name,
            quantity: parseFloat(ing.quantity) || 0,
            unit: ing.unit,
            createdAt: now,
          });
        }

        // Add steps
        for (let i = 0; i < formSteps.length; i++) {
          if (!formSteps[i].trim()) continue;
          await db.recipeSteps.add({
            id: generateUUID(),
            recipeId,
            stepNumber: i + 1,
            instruction: formSteps[i],
            createdAt: now,
          });
        }
      });

      addToast({ type: 'success', message: editingRecipe ? 'Resep diperbarui' : 'Resep ditambahkan' });
      setFormOpen(false);
    } catch (err: any) {
      addToast({ type: 'error', message: err.message || 'Gagal menyimpan' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await db.transaction('rw', [db.recipes, db.recipeIngredients, db.recipeSteps], async () => {
        await db.recipeIngredients.where('recipeId').equals(id).delete();
        await db.recipeSteps.where('recipeId').equals(id).delete();
        await db.recipes.delete(id);
      });
      addToast({ type: 'success', message: 'Resep berhasil dihapus' });
    } catch {
      addToast({ type: 'error', message: 'Gagal menghapus resep' });
    }
  };

  // Viewing a recipe detail inline
  if (viewingRecipeId && viewRecipe) {
    const viewMenuItem = (menuItems || []).find((m) => m.id === viewRecipe.menuItemId);

    return (
      <div className="space-y-4">
        <button
          onClick={() => setViewingRecipeId(null)}
          className="flex items-center gap-1 text-sm text-primary hover:opacity-80"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke Daftar Resep
        </button>

        <div className="bg-surface border border-border rounded-lg p-4">
          <h2 className="text-xl font-bold text-text-primary">{viewMenuItem?.name || 'Memuat...'}</h2>
          <div className="flex gap-2 mt-2">
            {viewRecipe.cookingTime && <Badge variant="info" size="sm">{viewRecipe.cookingTime} menit</Badge>}
            <Badge variant={viewRecipe.difficultyLevel === DifficultyLevel.Easy ? 'success' : viewRecipe.difficultyLevel === DifficultyLevel.Medium ? 'warning' : 'error'} size="sm">
              {difficultyOptions.find((d) => d.value === viewRecipe.difficultyLevel)?.label}
            </Badge>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-surface border border-border rounded-lg p-4">
            <h3 className="font-semibold text-text-primary mb-3">Bahan-Bahan</h3>
            <div className="space-y-2">
              {(viewIngredients || []).map((ing) => (
                <div key={ing.id} className="flex justify-between text-sm">
                  <span className="text-text-primary">{ing.name}</span>
                  <span className="text-text-secondary">{ing.quantity} {ing.unit}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-surface border border-border rounded-lg p-4">
            <h3 className="font-semibold text-text-primary mb-3">Langkah-Langkah</h3>
            <div className="space-y-3">
              {(viewSteps || []).map((step) => (
                <div key={step.id} className="flex gap-3">
                  <span className="flex-shrink-0 w-7 h-7 rounded-full bg-primary/15 text-primary text-sm font-bold flex items-center justify-center">
                    {step.stepNumber}
                  </span>
                  <p className="text-sm text-text-primary">{step.instruction}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {viewRecipe.notes && (
          <div className="bg-info/10 border border-info/30 rounded-lg p-4">
            <h3 className="font-semibold text-info mb-1">Catatan</h3>
            <p className="text-sm text-text-primary">{viewRecipe.notes}</p>
          </div>
        )}
      </div>
    );
  }

  // List view
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <SearchBar value={search} onChange={setSearch} placeholder="Cari resep..." className="flex-1 min-w-[200px]" />
        <Button onClick={() => openEditor()} icon={<Plus className="w-4 h-4" />}>Tambah Resep</Button>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-12 text-text-secondary">Belum ada resep</div>
      ) : (
        <div className="bg-surface border border-border rounded-lg overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-text-secondary border-b border-border">
                <th className="text-left px-4 py-3">Menu</th>
                <th className="text-left px-4 py-3">Waktu Masak</th>
                <th className="text-left px-4 py-3">Kesulitan</th>
                <th className="text-right px-4 py-3">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((recipe) => (
                <tr key={recipe.id} className="border-b border-border/50 hover:bg-surface-elevated/50">
                  <td className="px-4 py-3 text-text-primary font-medium">{getMenuItemName(recipe.menuItemId)}</td>
                  <td className="px-4 py-3 text-text-secondary">{recipe.cookingTime ? `${recipe.cookingTime} menit` : '-'}</td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={recipe.difficultyLevel === DifficultyLevel.Easy ? 'success' : recipe.difficultyLevel === DifficultyLevel.Medium ? 'warning' : 'error'}
                      size="sm"
                    >
                      {difficultyOptions.find((d) => d.value === recipe.difficultyLevel)?.label}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex gap-1 justify-end">
                      <Button size="sm" variant="ghost" onClick={() => setViewingRecipeId(recipe.id)}>Lihat</Button>
                      <Button size="sm" variant="ghost" onClick={() => openEditor(recipe)}>Edit</Button>
                      <Button size="sm" variant="ghost" onClick={() => handleDelete(recipe.id)}>Hapus</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Recipe Editor Modal */}
      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editingRecipe ? 'Edit Resep' : 'Tambah Resep'} size="xl">
        <div className="space-y-4 max-h-[70vh] overflow-y-auto">
          <Select label="Menu Item" options={menuItemOptions} value={formMenuItemId} onChange={setFormMenuItemId} placeholder="Pilih menu..." />

          <div className="grid grid-cols-2 gap-4">
            <Input label="Waktu Masak (menit)" type="number" value={formCookingTime} onChange={(e) => setFormCookingTime(e.target.value)} />
            <Select label="Kesulitan" options={difficultyOptions} value={formDifficulty} onChange={setFormDifficulty} />
          </div>

          {/* Ingredients */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-text-secondary">Bahan-Bahan</label>
              <Button size="sm" variant="ghost" onClick={() => setFormIngredients([...formIngredients, { name: '', quantity: '', unit: '', inventoryItemId: '' }])}>
                <Plus className="w-3 h-3" /> Tambah Bahan
              </Button>
            </div>
            {formIngredients.map((ing, i) => (
              <div key={i} className="flex gap-2 mb-2 items-end">
                <Input placeholder="Nama bahan" value={ing.name} onChange={(e) => { const newIngs = [...formIngredients]; newIngs[i].name = e.target.value; setFormIngredients(newIngs); }} className="flex-1" />
                <Input placeholder="Jumlah" type="number" value={ing.quantity} onChange={(e) => { const newIngs = [...formIngredients]; newIngs[i].quantity = e.target.value; setFormIngredients(newIngs); }} className="w-20" />
                <Input placeholder="Satuan" value={ing.unit} onChange={(e) => { const newIngs = [...formIngredients]; newIngs[i].unit = e.target.value; setFormIngredients(newIngs); }} className="w-20" />
                <Select options={inventoryOptions} value={ing.inventoryItemId} onChange={(v) => { const newIngs = [...formIngredients]; newIngs[i].inventoryItemId = v; setFormIngredients(newIngs); }} className="w-40" placeholder="Stok..." />
                <button onClick={() => setFormIngredients(formIngredients.filter((_, j) => j !== i))} className="p-2 text-error hover:bg-error/10 rounded">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Steps */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-text-secondary">Langkah-Langkah</label>
              <Button size="sm" variant="ghost" onClick={() => setFormSteps([...formSteps, ''])}>
                <Plus className="w-3 h-3" /> Tambah Langkah
              </Button>
            </div>
            {formSteps.map((step, i) => (
              <div key={i} className="flex gap-2 mb-2 items-start">
                <span className="w-7 h-9 flex items-center justify-center text-sm text-text-secondary font-bold">{i + 1}.</span>
                <textarea
                  value={step}
                  onChange={(e) => { const newSteps = [...formSteps]; newSteps[i] = e.target.value; setFormSteps(newSteps); }}
                  className="flex-1 bg-surface-elevated border border-border rounded px-3 py-2 text-sm text-text-primary resize-none h-16 focus:outline-none focus:border-primary"
                  placeholder="Instruksi langkah..."
                />
                <button onClick={() => setFormSteps(formSteps.filter((_, j) => j !== i))} className="p-2 text-error hover:bg-error/10 rounded mt-1">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <Input label="Catatan / Tips" value={formNotes} onChange={(e) => setFormNotes(e.target.value)} placeholder="Catatan tambahan (opsional)" />

          <div className="flex gap-2 justify-end pt-2">
            <Button variant="ghost" onClick={() => setFormOpen(false)}>Batal</Button>
            <Button onClick={handleSave} loading={saving} disabled={!formMenuItemId}>Simpan</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
