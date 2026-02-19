// Entity interfaces for Logia POS — derived from entities.json (18 entities)

import {
  UserRole,
  TableStatus,
  OrderStatus,
  ShiftStatus,
  StockMovementType,
  DifficultyLevel,
  VoidType,
  VoidReason,
  DiscountType,
  DiscountAppliedTo,
  PaymentMethodType,
} from './enums';

export interface User {
  id: string;
  username: string;
  passwordHash: string;
  role: UserRole;
  displayName: string;
  pin: string | null;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UserPermission {
  id: string;
  userId: string;
  permissionKey: string;
  granted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  categoryId: string;
  description: string | null;
  isAvailable: boolean;
  imageUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Recipe {
  id: string;
  menuItemId: string;
  cookingTime: number | null;
  difficultyLevel: DifficultyLevel;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RecipeIngredient {
  id: string;
  recipeId: string;
  inventoryItemId: string | null;
  name: string;
  quantity: number;
  unit: string;
  createdAt: string;
}

export interface RecipeStep {
  id: string;
  recipeId: string;
  stepNumber: number;
  instruction: string;
  createdAt: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  minimumThreshold: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface StockMovement {
  id: string;
  inventoryItemId: string;
  type: StockMovementType;
  quantityChange: number;
  reason: string | null;
  orderId: string | null;
  userId: string | null;
  createdAt: string;
}

export interface Table {
  id: string;
  number: number;
  name: string;
  capacity: number;
  status: TableStatus;
  activeOrderId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  tableId: string;
  waiterId: string;
  status: OrderStatus;
  specialNotes: string | null;
  subtotal: number;
  discountId: string | null;
  discountAmount: number;
  cookingStartedAt: string | null;
  readyAt: string | null;
  servedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  menuItemId: string;
  menuItemName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  isAdditional: boolean;
  specialNotes: string | null;
  createdAt: string;
}

export interface Shift {
  id: string;
  shiftNumber: string;
  cashierId: string;
  openingBalance: number;
  startTime: string;
  endTime: string | null;
  cashSalesTotal: number;
  digitalSalesTotal: number;
  totalRevenue: number;
  voidCount: number;
  voidTotal: number;
  discountTotal: number;
  transactionCount: number;
  expectedCash: number | null;
  actualCash: number | null;
  discrepancy: number | null;
  closingNotes: string | null;
  status: ShiftStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  id: string;
  transactionNumber: string;
  orderId: string;
  shiftId: string;
  cashierId: string;
  tableNumber: number;
  subtotal: number;
  discountName: string | null;
  discountAmount: number;
  subtotalAfterDiscount: number;
  ppnRate: number;
  ppnAmount: number;
  grandTotal: number;
  paymentMethod: string;
  digitalPaymentRef: string | null;
  transferProofUrl: string | null;
  amountPaid: number;
  changeAmount: number;
  isVoided: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface VoidRecord {
  id: string;
  voidNumber: string;
  orderId: string;
  transactionId: string | null;
  shiftId: string | null;
  voidType: VoidType;
  voidReason: VoidReason;
  voidNotes: string | null;
  voidedBy: string;
  voidAmount: number;
  createdAt: string;
}

export interface Discount {
  id: string;
  name: string;
  type: DiscountType;
  value: number;
  appliedTo: DiscountAppliedTo;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Settings {
  id: string;
  ppnEnabled: boolean;
  ppnRate: number;
  restaurantName: string | null;
  restaurantAddress: string | null;
  receiptFooter: string | null;
  restaurantLogoUrl: string | null;
  showPpnOnReceipt: boolean;
  updatedAt: string;
}

export interface PaymentMethodConfig {
  id: string;
  methodType: PaymentMethodType;
  providerName: string;
  isEnabled: boolean;
  qrImageUrl: string | null;
  bankName: string | null;
  bankAccountNumber: string | null;
  bankAccountHolder: string | null;
  createdAt: string;
  updatedAt: string;
}
