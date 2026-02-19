// App-wide constants for Logia POS

export const APP_NAME = 'Logia POS';
export const APP_VERSION = '1.0.0';

// Auth
export const AUTH_TOKEN_EXPIRY_HOURS = 12;
export const PIN_LENGTH_MIN = 4;
export const PIN_LENGTH_MAX = 6;
export const PIN_MAX_ATTEMPTS = 3;
export const PIN_LOCKOUT_MINUTES = 5;

// Orders
export const ORDER_NUMBER_PREFIX = 'ORD';
export const KITCHEN_LATE_THRESHOLD_MINUTES = 15;

// Shifts
export const SHIFT_NUMBER_PREFIX = 'SHF';

// Transactions
export const TRANSACTION_NUMBER_PREFIX = 'TRX';

// Voids
export const VOID_NUMBER_PREFIX = 'VOID';

// Inventory
export const LOW_STOCK_WARNING_THRESHOLD = 0; // items at or below minimumThreshold

// Currency
export const CURRENCY_CODE = 'IDR';
export const CURRENCY_SYMBOL = 'Rp';
export const CURRENCY_LOCALE = 'id-ID';

// PPN (default, can be overridden in settings)
export const DEFAULT_PPN_RATE = 11;
export const DEFAULT_PPN_ENABLED = true;

// Tables
export const DEFAULT_TABLE_COUNT = 10;
export const DEFAULT_TABLE_CAPACITY = 4;

// Sync
export const SYNC_INTERVAL_MS = 30_000; // 30 seconds
export const SYNC_BATCH_SIZE = 100;

// UI
export const TOAST_DURATION_MS = 4_000;
export const DEBOUNCE_SEARCH_MS = 300;
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

// Date formats
export const DATE_FORMAT = 'dd/MM/yyyy';
export const TIME_FORMAT = 'HH:mm';
export const DATETIME_FORMAT = 'dd/MM/yyyy HH:mm';

// Theme colors (from style.json)
export const THEME = {
  primary: '#2D8CF0',
  primaryLight: '#5BA8F5',
  primaryDark: '#1A6FC4',
  secondary: '#0D1B2A',
  accent: '#42B4F5',
  background: '#0F1923',
  surface: '#162433',
  surfaceElevated: '#1C2E42',
  textPrimary: '#E8F1FA',
  textSecondary: '#8BA3BC',
  border: '#253545',
  error: '#EF4444',
  warning: '#F59E0B',
  success: '#22C55E',
  info: '#3B82F6',
} as const;
