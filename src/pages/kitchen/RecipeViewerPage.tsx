import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Clock, ChefHat } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/database';
import { useMenuItems } from '@/db/hooks';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SearchBar } from '@/components/common/SearchBar';
import { DifficultyLevel } from '@/types/enums';

const difficultyColors: Record<string, { variant: 'success' | 'warning' | 'error'; label: string }> = {
  [DifficultyLevel.Easy]: { variant: 'success', label: 'Mudah' },
  [DifficultyLevel.Medium]: { variant: 'warning', label: 'Sedang' },
  [DifficultyLevel.Hard]: { variant: 'error', label: 'Sulit' },
};

export default function RecipeViewerPage() {
  const { menuItemId } = useParams<{ menuItemId: string }>();
  const navigate = useNavigate();
  const menuItems = useMenuItems();
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(menuItemId || null);

  const recipe = useLiveQuery(
    () => selectedId ? db.recipes.where('menuItemId').equals(selectedId).first() : undefined,
    [selectedId],
  );

  const ingredients = useLiveQuery(
    () => recipe ? db.recipeIngredients.where('recipeId').equals(recipe.id).toArray() : [],
    [recipe?.id],
  );

  const steps = useLiveQuery(
    () => recipe ? db.recipeSteps.where('recipeId').equals(recipe.id).sortBy('stepNumber') : [],
    [recipe?.id],
  );

  const menuItem = useLiveQuery(
    () => selectedId ? db.menuItems.get(selectedId) : undefined,
    [selectedId],
  );

  // If no specific item selected, show menu list for browsing
  if (!selectedId) {
    const filtered = (menuItems || []).filter((m) =>
      !search || m.name.toLowerCase().includes(search.toLowerCase()),
    );

    return (
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-text-primary">Resep Masakan</h2>
        <SearchBar value={search} onChange={setSearch} placeholder="Cari resep..." />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {filtered.map((item) => (
            <button
              key={item.id}
              onClick={() => setSelectedId(item.id)}
              className="bg-surface border border-border rounded-lg p-3 text-left hover:border-primary transition-colors"
            >
              <p className="text-sm font-medium text-text-primary">{item.name}</p>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Recipe detail view
  const difficulty = recipe?.difficultyLevel ? difficultyColors[recipe.difficultyLevel] : null;

  return (
    <div className="space-y-4">
      {/* Back Button */}
      <button
        onClick={() => {
          if (menuItemId) navigate('/kitchen/recipe');
          else setSelectedId(null);
        }}
        className="flex items-center gap-1 text-sm text-primary hover:opacity-80 transition-opacity"
      >
        <ArrowLeft className="w-4 h-4" /> Kembali ke Daftar Resep
      </button>

      {/* Recipe Header */}
      <div className="bg-surface border border-border rounded-lg p-4">
        <h2 className="text-xl font-bold text-text-primary">{menuItem?.name || 'Memuat...'}</h2>
        <div className="flex gap-2 mt-2">
          {recipe?.cookingTime && (
            <Badge variant="info" size="sm">
              <Clock className="w-3 h-3 inline mr-1" />
              {recipe.cookingTime} menit
            </Badge>
          )}
          {difficulty && (
            <Badge variant={difficulty.variant} size="sm">{difficulty.label}</Badge>
          )}
        </div>
      </div>

      {!recipe ? (
        <div className="text-center py-8 text-text-secondary">
          <ChefHat className="w-12 h-12 mx-auto mb-2 opacity-50" />
          <p>Resep belum tersedia untuk item ini</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Ingredients */}
          <div className="bg-surface border border-border rounded-lg p-4">
            <h3 className="font-semibold text-text-primary mb-3">Bahan-Bahan</h3>
            <div className="space-y-2">
              {(ingredients || []).map((ing) => (
                <div key={ing.id} className="flex justify-between text-sm">
                  <span className="text-text-primary">{ing.name}</span>
                  <span className="text-text-secondary">{ing.quantity} {ing.unit}</span>
                </div>
              ))}
              {(ingredients || []).length === 0 && (
                <p className="text-sm text-text-secondary">Belum ada bahan</p>
              )}
            </div>
          </div>

          {/* Steps */}
          <div className="bg-surface border border-border rounded-lg p-4">
            <h3 className="font-semibold text-text-primary mb-3">Langkah-Langkah</h3>
            <div className="space-y-3">
              {(steps || []).map((step) => (
                <div key={step.id} className="flex gap-3">
                  <span className="flex-shrink-0 w-7 h-7 rounded-full bg-primary/15 text-primary text-sm font-bold flex items-center justify-center">
                    {step.stepNumber}
                  </span>
                  <p className="text-sm text-text-primary leading-relaxed">{step.instruction}</p>
                </div>
              ))}
              {(steps || []).length === 0 && (
                <p className="text-sm text-text-secondary">Belum ada langkah</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Notes */}
      {recipe?.notes && (
        <div className="bg-info/10 border border-info/30 rounded-lg p-4">
          <h3 className="font-semibold text-info mb-1">Tips & Catatan</h3>
          <p className="text-sm text-text-primary">{recipe.notes}</p>
        </div>
      )}
    </div>
  );
}
