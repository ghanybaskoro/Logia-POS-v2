// Zod validation schemas for form validation

import { z } from 'zod';
import { PIN_LENGTH_MIN, PIN_LENGTH_MAX } from '../config/constants';

// Auth
export const loginSchema = z.object({
  username: z.string().min(1, 'Username wajib diisi'),
  password: z.string().min(1, 'Password wajib diisi'),
});

export const pinSchema = z.object({
  pin: z
    .string()
    .min(PIN_LENGTH_MIN, `PIN minimal ${PIN_LENGTH_MIN} digit`)
    .max(PIN_LENGTH_MAX, `PIN maksimal ${PIN_LENGTH_MAX} digit`)
    .regex(/^\d+$/, 'PIN hanya boleh angka'),
});

// User
export const createUserSchema = z.object({
  username: z.string().min(1, 'Username wajib diisi').max(100),
  password: z.string().min(6, 'Password minimal 6 karakter'),
  displayName: z.string().min(1, 'Nama tampilan wajib diisi').max(150),
  role: z.enum(['waiter-cashier', 'chef']),
  pin: z
    .string()
    .min(PIN_LENGTH_MIN)
    .max(PIN_LENGTH_MAX)
    .regex(/^\d+$/)
    .optional()
    .or(z.literal('')),
});

export const updateUserSchema = z.object({
  displayName: z.string().min(1).max(150).optional(),
  password: z.string().min(6).optional().or(z.literal('')),
  role: z.enum(['owner', 'waiter-cashier', 'chef']).optional(),
  isActive: z.boolean().optional(),
  pin: z
    .string()
    .min(PIN_LENGTH_MIN)
    .max(PIN_LENGTH_MAX)
    .regex(/^\d+$/)
    .optional()
    .or(z.literal('')),
});

// Category
export const categorySchema = z.object({
  name: z.string().min(1, 'Nama kategori wajib diisi').max(100),
  sortOrder: z.number().int().min(0).optional(),
});

// Menu Item
export const menuItemSchema = z.object({
  name: z.string().min(1, 'Nama menu wajib diisi').max(200),
  price: z.number().min(0, 'Harga tidak boleh negatif'),
  categoryId: z.string().uuid('Pilih kategori'),
  description: z.string().max(1000).optional().or(z.literal('')),
  isAvailable: z.boolean().optional(),
});

// Recipe
export const recipeSchema = z.object({
  menuItemId: z.string().uuid(),
  cookingTime: z.number().int().min(0).optional(),
  difficultyLevel: z.enum(['easy', 'medium', 'hard']).optional(),
  notes: z.string().optional().or(z.literal('')),
  ingredients: z
    .array(
      z.object({
        name: z.string().min(1, 'Nama bahan wajib diisi'),
        quantity: z.number().min(0),
        unit: z.string().min(1, 'Satuan wajib diisi'),
        inventoryItemId: z.string().uuid().optional().or(z.literal('')),
      }),
    )
    .min(1, 'Minimal satu bahan'),
  steps: z
    .array(
      z.object({
        stepNumber: z.number().int().min(1),
        instruction: z.string().min(1, 'Instruksi wajib diisi'),
      }),
    )
    .min(1, 'Minimal satu langkah'),
});

// Inventory Item
export const inventoryItemSchema = z.object({
  name: z.string().min(1, 'Nama item wajib diisi').max(200),
  quantity: z.number().min(0, 'Jumlah tidak boleh negatif'),
  unit: z.string().min(1, 'Satuan wajib diisi').max(50),
  minimumThreshold: z.number().min(0).optional(),
});

export const restockSchema = z.object({
  quantity: z.number().min(0.01, 'Jumlah harus lebih dari 0'),
  reason: z.string().optional().or(z.literal('')),
});

export const adjustStockSchema = z.object({
  quantityChange: z.number().refine((v) => v !== 0, 'Jumlah perubahan tidak boleh nol'),
  reason: z.string().min(1, 'Alasan wajib diisi'),
});

// Order
export const createOrderSchema = z.object({
  tableId: z.string().uuid('Pilih meja'),
  items: z
    .array(
      z.object({
        menuItemId: z.string().uuid(),
        quantity: z.number().int().min(1),
        specialNotes: z.string().optional().or(z.literal('')),
      }),
    )
    .min(1, 'Pesanan harus memiliki minimal satu item'),
  specialNotes: z.string().optional().or(z.literal('')),
  discountId: z.string().uuid().optional().or(z.literal('')),
});

export const addOrderItemsSchema = z.object({
  items: z
    .array(
      z.object({
        menuItemId: z.string().uuid(),
        quantity: z.number().int().min(1),
        specialNotes: z.string().optional().or(z.literal('')),
      }),
    )
    .min(1, 'Harus ada minimal satu item tambahan'),
});

// Payment
export const paymentSchema = z.object({
  orderId: z.string().uuid(),
  paymentMethod: z.string().min(1, 'Pilih metode pembayaran'),
  amountPaid: z.number().min(0, 'Jumlah bayar tidak boleh negatif'),
  digitalPaymentRef: z.string().optional().or(z.literal('')),
  discountId: z.string().uuid().optional().or(z.literal('')),
});

// Shift
export const openShiftSchema = z.object({
  openingBalance: z.number().min(0, 'Saldo awal tidak boleh negatif'),
});

export const closeShiftSchema = z.object({
  actualCash: z.number().min(0, 'Jumlah kas tidak boleh negatif'),
  closingNotes: z.string().optional().or(z.literal('')),
});

// Void
export const voidTransactionSchema = z.object({
  voidType: z.enum(['full_void', 'partial_void']),
  voidReason: z.enum(['salah_input', 'customer_batal', 'item_habis', 'lainnya']),
  voidNotes: z.string().optional().or(z.literal('')),
});

export const cancelOrderSchema = z.object({
  reason: z.enum(['salah_input', 'customer_batal', 'item_habis', 'lainnya']),
  notes: z.string().optional().or(z.literal('')),
});

// Discount
export const discountSchema = z.object({
  name: z.string().min(1, 'Nama diskon wajib diisi').max(200),
  type: z.enum(['percentage', 'fixed_amount']),
  value: z.number().min(0, 'Nilai diskon tidak boleh negatif'),
  appliedTo: z.enum(['whole_order', 'specific_items']).optional(),
  isActive: z.boolean().optional(),
});

// Settings
export const settingsSchema = z.object({
  ppnEnabled: z.boolean().optional(),
  ppnRate: z.number().min(0).max(100).optional(),
  restaurantName: z.string().max(200).optional().or(z.literal('')),
  restaurantAddress: z.string().max(500).optional().or(z.literal('')),
  receiptFooter: z.string().max(500).optional().or(z.literal('')),
  showPpnOnReceipt: z.boolean().optional(),
});

// Payment Method Config
export const paymentMethodConfigSchema = z.object({
  isEnabled: z.boolean().optional(),
  bankName: z.string().max(100).optional().or(z.literal('')),
  bankAccountNumber: z.string().max(50).optional().or(z.literal('')),
  bankAccountHolder: z.string().max(200).optional().or(z.literal('')),
});
