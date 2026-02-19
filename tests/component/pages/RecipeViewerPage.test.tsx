/**
 * Recipe Viewer Page (S-007) -- Phase B real render tests
 * Source: F-006, S-007
 * Route: /kitchen/recipe/:menuItemId
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import React from 'react';
import { DifficultyLevel } from '@/types/enums';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useParams: () => ({ menuItemId: 'mi-1' }),
  };
});

const mockMenuItem = { id: 'mi-1', name: 'Nasi Goreng', price: 25000, categoryId: 'cat-1', isAvailable: true };

const mockRecipe = {
  id: 'rec-1',
  menuItemId: 'mi-1',
  cookingTime: 15,
  difficultyLevel: DifficultyLevel.Medium,
  notes: 'Gunakan api besar saat menggoreng',
  createdAt: '',
  updatedAt: '',
};

const mockIngredients = [
  { id: 'ri-1', recipeId: 'rec-1', inventoryItemId: null, name: 'Nasi', quantity: 200, unit: 'gram' },
  { id: 'ri-2', recipeId: 'rec-1', inventoryItemId: null, name: 'Kecap Manis', quantity: 2, unit: 'sdm' },
];

const mockSteps = [
  { id: 'rs-1', recipeId: 'rec-1', stepNumber: 1, instruction: 'Panaskan wajan dengan minyak' },
  { id: 'rs-2', recipeId: 'rec-1', stepNumber: 2, instruction: 'Masukkan nasi dan aduk rata' },
];

vi.mock('dexie-react-hooks', () => ({
  useLiveQuery: (fn: any) => {
    const fnStr = fn.toString();
    if (fnStr.includes('recipes') && fnStr.includes('menuItemId')) return mockRecipe;
    if (fnStr.includes('recipeIngredients')) return mockIngredients;
    if (fnStr.includes('recipeSteps')) return mockSteps;
    if (fnStr.includes('menuItems') && fnStr.includes('get')) return mockMenuItem;
    return undefined;
  },
}));

vi.mock('@/db/database', () => ({
  db: {
    recipes: { where: vi.fn().mockReturnThis(), equals: vi.fn().mockReturnThis(), first: vi.fn() },
    recipeIngredients: { where: vi.fn().mockReturnThis(), equals: vi.fn().mockReturnThis(), toArray: vi.fn() },
    recipeSteps: { where: vi.fn().mockReturnThis(), equals: vi.fn().mockReturnThis(), sortBy: vi.fn() },
    menuItems: { get: vi.fn() },
  },
}));

vi.mock('@/db/hooks', () => ({
  useMenuItems: () => [mockMenuItem],
}));

import RecipeViewerPage from '@/pages/kitchen/RecipeViewerPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <RecipeViewerPage />
    </MemoryRouter>,
  );
}

describe('RecipeViewerPage (S-007)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // S-007: Recipe Header
  it('should display menu item name', () => {
    renderPage();
    expect(screen.getByText('Nasi Goreng')).toBeInTheDocument();
  });

  it('should display cooking time badge', () => {
    renderPage();
    expect(screen.getByText(/15 menit/)).toBeInTheDocument();
  });

  it('should display difficulty badge', () => {
    renderPage();
    expect(screen.getByText('Sedang')).toBeInTheDocument();
  });

  // S-007: Ingredients List
  describe('Ingredients List', () => {
    it('should display Bahan-Bahan heading', () => {
      renderPage();
      expect(screen.getByText('Bahan-Bahan')).toBeInTheDocument();
    });

    it('should display ingredients with quantities and units', () => {
      renderPage();
      expect(screen.getByText('Nasi')).toBeInTheDocument();
      expect(screen.getByText('200 gram')).toBeInTheDocument();
      expect(screen.getByText('Kecap Manis')).toBeInTheDocument();
      expect(screen.getByText('2 sdm')).toBeInTheDocument();
    });
  });

  // S-007: Cooking Steps
  describe('Cooking Steps', () => {
    it('should display Langkah-Langkah heading', () => {
      renderPage();
      expect(screen.getByText('Langkah-Langkah')).toBeInTheDocument();
    });

    it('should display numbered step instructions', () => {
      renderPage();
      expect(screen.getByText('Panaskan wajan dengan minyak')).toBeInTheDocument();
      expect(screen.getByText('Masukkan nasi dan aduk rata')).toBeInTheDocument();
    });
  });

  // S-007: Notes & Tips
  it('should display notes section', () => {
    renderPage();
    expect(screen.getByText('Tips & Catatan')).toBeInTheDocument();
    expect(screen.getByText('Gunakan api besar saat menggoreng')).toBeInTheDocument();
  });

  // Navigation
  it('should have back button', () => {
    renderPage();
    expect(screen.getByText('Kembali ke Daftar Resep')).toBeInTheDocument();
  });
});
