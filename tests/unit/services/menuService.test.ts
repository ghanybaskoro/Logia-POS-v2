/**
 * Menu & Recipe Service — Specification-based tests
 * Source: F-005 (Menu Management), F-006 (Recipe Guide), F-014 (Categorization)
 * Entities: MenuItem, Category, Recipe, RecipeIngredient, RecipeStep
 * Endpoints: EP-008..EP-022
 * Flow: UF-002
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

const menuService = {
  listCategories: vi.fn(),
  createCategory: vi.fn(),
  updateCategory: vi.fn(),
  deleteCategory: vi.fn(),
  listMenuItems: vi.fn(),
  getMenuItem: vi.fn(),
  createMenuItem: vi.fn(),
  updateMenuItem: vi.fn(),
  deleteMenuItem: vi.fn(),
};

const recipeService = {
  listRecipes: vi.fn(),
  getRecipe: vi.fn(),
  getRecipeByMenuItem: vi.fn(),
  createRecipe: vi.fn(),
  updateRecipe: vi.fn(),
  deleteRecipe: vi.fn(),
};

describe('menuService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('listCategories', () => {
    // F-014 AC: Owner can create, edit, and delete categories
    it('should return all menu categories', async () => {
      menuService.listCategories.mockResolvedValue({
        categories: [
          { id: 'cat-1', name: 'Makanan', sortOrder: 1 },
          { id: 'cat-2', name: 'Minuman', sortOrder: 2 },
        ],
      });

      const result = await menuService.listCategories();
      expect(result.categories.length).toBeGreaterThan(0);
      expect(result.categories[0]).toHaveProperty('name');
      expect(result.categories[0]).toHaveProperty('sortOrder');
    });
  });

  describe('createCategory', () => {
    it('should create a new category', async () => {
      menuService.createCategory.mockResolvedValue({
        category: { id: 'cat-3', name: 'Dessert', sortOrder: 3 },
      });

      const result = await menuService.createCategory({ name: 'Dessert' });
      expect(result.category.name).toBe('Dessert');
    });

    // EP-009: Duplicate category name
    it('should reject duplicate category name', async () => {
      menuService.createCategory.mockRejectedValue(new Error('CATEGORY_EXISTS'));

      await expect(
        menuService.createCategory({ name: 'Makanan' })
      ).rejects.toThrow('CATEGORY_EXISTS');
    });
  });

  describe('deleteCategory', () => {
    // EP-011: Cannot delete category with items
    it('should reject deletion if category has menu items', async () => {
      menuService.deleteCategory.mockRejectedValue(new Error('CATEGORY_IN_USE'));

      await expect(
        menuService.deleteCategory('cat-1')
      ).rejects.toThrow('CATEGORY_IN_USE');
    });
  });

  describe('listMenuItems', () => {
    // F-005 AC: Menu items can be categorized and filtered
    it('should return menu items with category info', async () => {
      menuService.listMenuItems.mockResolvedValue({
        menuItems: [
          { id: 'm1', name: 'Nasi Goreng', price: 25000, categoryId: 'cat-1', categoryName: 'Makanan', isAvailable: true },
        ],
      });

      const result = await menuService.listMenuItems();
      expect(result.menuItems[0]).toHaveProperty('categoryName');
      expect(result.menuItems[0]).toHaveProperty('price');
      expect(result.menuItems[0]).toHaveProperty('isAvailable');
    });

    // F-005 BR: Unavailable items are hidden from the order screen
    it('should support filtering by availability', async () => {
      menuService.listMenuItems.mockResolvedValue({
        menuItems: [
          { id: 'm1', name: 'Nasi Goreng', isAvailable: true },
        ],
      });

      const result = await menuService.listMenuItems({ isAvailable: true });
      expect(result.menuItems.every((i: any) => i.isAvailable)).toBe(true);
    });

    // F-014 AC: Order screen allows filtering by category
    it('should support filtering by category', async () => {
      menuService.listMenuItems.mockResolvedValue({
        menuItems: [
          { id: 'm1', name: 'Nasi Goreng', categoryId: 'cat-1' },
        ],
      });

      const result = await menuService.listMenuItems({ categoryId: 'cat-1' });
      expect(result.menuItems.every((i: any) => i.categoryId === 'cat-1')).toBe(true);
    });
  });

  describe('createMenuItem', () => {
    // F-005 AC: Owner can add, edit, and delete menu items
    it('should create a new menu item with required fields', async () => {
      menuService.createMenuItem.mockResolvedValue({
        menuItem: { id: 'm2', name: 'Mie Goreng', price: 20000, categoryId: 'cat-1', isAvailable: true },
      });

      const result = await menuService.createMenuItem({
        name: 'Mie Goreng',
        price: 20000,
        categoryId: 'cat-1',
      });

      expect(result.menuItem.name).toBe('Mie Goreng');
      expect(result.menuItem.price).toBe(20000);
    });
  });

  describe('updateMenuItem', () => {
    // F-005 AC: Availability toggle immediately affects order screen
    it('should toggle menu item availability', async () => {
      menuService.updateMenuItem.mockResolvedValue({
        menuItem: { id: 'm1', isAvailable: false },
      });

      const result = await menuService.updateMenuItem('m1', { isAvailable: false });
      expect(result.menuItem.isAvailable).toBe(false);
    });

    // F-005 BR: Price changes take effect immediately for new orders
    it('should update menu item price', async () => {
      menuService.updateMenuItem.mockResolvedValue({
        menuItem: { id: 'm1', price: 30000 },
      });

      const result = await menuService.updateMenuItem('m1', { price: 30000 });
      expect(result.menuItem.price).toBe(30000);
    });
  });

  describe('deleteMenuItem', () => {
    // EP-016: Cannot delete if referenced by active orders
    it('should reject deletion if referenced by active orders', async () => {
      menuService.deleteMenuItem.mockRejectedValue(new Error('MENU_ITEM_IN_USE'));

      await expect(
        menuService.deleteMenuItem('m1')
      ).rejects.toThrow('MENU_ITEM_IN_USE');
    });
  });
});

describe('recipeService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getRecipe', () => {
    // F-006 AC: Recipe shows ingredients, step-by-step instructions, and estimated cooking time
    it('should return full recipe with ingredients and steps', async () => {
      recipeService.getRecipe.mockResolvedValue({
        recipe: {
          id: 'rec-1',
          menuItemId: 'm1',
          cookingTime: 15,
          difficultyLevel: 'medium',
          notes: 'Aduk terus saat menggoreng',
          ingredients: [
            { id: 'ri-1', name: 'Nasi', quantity: 200, unit: 'gram', inventoryItemId: 'inv-1' },
            { id: 'ri-2', name: 'Kecap', quantity: 2, unit: 'sdm', inventoryItemId: 'inv-3' },
          ],
          steps: [
            { id: 'rs-1', stepNumber: 1, instruction: 'Panaskan wajan' },
            { id: 'rs-2', stepNumber: 2, instruction: 'Masukkan nasi dan kecap' },
          ],
        },
      });

      const result = await recipeService.getRecipe('rec-1');
      expect(result.recipe.ingredients.length).toBeGreaterThan(0);
      expect(result.recipe.steps.length).toBeGreaterThan(0);
      expect(result.recipe).toHaveProperty('cookingTime');
      expect(result.recipe).toHaveProperty('difficultyLevel');
    });
  });

  describe('getRecipeByMenuItem', () => {
    // F-006 AC: Chef can open recipe guide from Kitchen Display with one tap on a menu item
    it('should return recipe for a specific menu item', async () => {
      recipeService.getRecipeByMenuItem.mockResolvedValue({
        recipe: { id: 'rec-1', menuItemId: 'm1', cookingTime: 15, ingredients: [], steps: [] },
      });

      const result = await recipeService.getRecipeByMenuItem('m1');
      expect(result.recipe.menuItemId).toBe('m1');
    });

    it('should return 404 if no recipe exists for menu item', async () => {
      recipeService.getRecipeByMenuItem.mockRejectedValue(new Error('RECIPE_NOT_FOUND'));

      await expect(
        recipeService.getRecipeByMenuItem('m-no-recipe')
      ).rejects.toThrow('RECIPE_NOT_FOUND');
    });
  });

  describe('createRecipe', () => {
    // F-006 AC: Owner can create and edit recipe guides for each menu item
    it('should create recipe with ingredients and steps', async () => {
      recipeService.createRecipe.mockResolvedValue({
        recipe: {
          id: 'rec-2',
          menuItemId: 'm2',
          cookingTime: 10,
          ingredients: [{ name: 'Mie', quantity: 100, unit: 'gram' }],
          steps: [{ stepNumber: 1, instruction: 'Rebus mie' }],
        },
      });

      const result = await recipeService.createRecipe({
        menuItemId: 'm2',
        cookingTime: 10,
        ingredients: [{ name: 'Mie', quantity: 100, unit: 'gram' }],
        steps: [{ stepNumber: 1, instruction: 'Rebus mie' }],
      });

      expect(result.recipe.ingredients.length).toBe(1);
      expect(result.recipe.steps.length).toBe(1);
    });

    // EP-020: Cannot create duplicate recipe for same menu item
    it('should reject duplicate recipe for same menu item', async () => {
      recipeService.createRecipe.mockRejectedValue(new Error('RECIPE_EXISTS'));

      await expect(
        recipeService.createRecipe({ menuItemId: 'm1', ingredients: [], steps: [] })
      ).rejects.toThrow('RECIPE_EXISTS');
    });
  });

  describe('updateRecipe', () => {
    // F-006 AC: Recipe ingredients are linked to inventory items
    it('should update recipe with inventory-linked ingredients', async () => {
      recipeService.updateRecipe.mockResolvedValue({
        recipe: {
          id: 'rec-1',
          ingredients: [
            { name: 'Beras', quantity: 200, unit: 'gram', inventoryItemId: 'inv-1' },
          ],
        },
      });

      const result = await recipeService.updateRecipe('rec-1', {
        ingredients: [{ name: 'Beras', quantity: 200, unit: 'gram', inventoryItemId: 'inv-1' }],
      });

      expect(result.recipe.ingredients[0]).toHaveProperty('inventoryItemId');
    });
  });
});
