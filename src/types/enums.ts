// Enums for Logia POS — derived from entities.json

export enum UserRole {
  Owner = 'owner',
  WaiterCashier = 'waiter-cashier',
  Chef = 'chef',
}

export enum TableStatus {
  Available = 'available',
  Occupied = 'occupied',
  NeedsPayment = 'needs_payment',
}

export enum OrderStatus {
  Pending = 'pending',
  Cooking = 'cooking',
  Ready = 'ready',
  Served = 'served',
  Paid = 'paid',
  Cancelled = 'cancelled',
  Voided = 'voided',
}

export enum ShiftStatus {
  Open = 'open',
  Closed = 'closed',
}

export enum StockMovementType {
  AutoDeduction = 'auto_deduction',
  Restock = 'restock',
  Adjustment = 'adjustment',
}

export enum DifficultyLevel {
  Easy = 'easy',
  Medium = 'medium',
  Hard = 'hard',
}

export enum VoidType {
  FullVoid = 'full_void',
  PartialVoid = 'partial_void',
  CancelBeforePayment = 'cancel_before_payment',
}

export enum VoidReason {
  SalahInput = 'salah_input',
  CustomerBatal = 'customer_batal',
  ItemHabis = 'item_habis',
  Lainnya = 'lainnya',
}

export enum DiscountType {
  Percentage = 'percentage',
  FixedAmount = 'fixed_amount',
}

export enum DiscountAppliedTo {
  WholeOrder = 'whole_order',
  SpecificItems = 'specific_items',
}

export enum PaymentMethodType {
  Tunai = 'tunai',
  Qris = 'qris',
  Ewallet = 'ewallet',
  TransferBank = 'transfer_bank',
}
