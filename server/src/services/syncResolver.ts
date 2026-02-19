/**
 * Sync conflict resolution service.
 * Uses last-write-wins strategy with timestamp comparison.
 *
 * For UMKM with 1-2 devices, complex CRDT-based sync is over-engineering.
 * Last-write-wins based on updatedAt timestamps handles the common case.
 * Conflicts (same record edited on two devices while both offline) are rare
 * and flagged for manual resolution.
 */

export interface SyncChange {
  entity: string;
  action: 'create' | 'update' | 'delete';
  id: string;
  data: Record<string, unknown> | null;
  updatedAt: string;
}

export interface SyncConflict {
  entity: string;
  id: string;
  clientUpdatedAt: string;
  serverUpdatedAt: string;
  resolution: 'client_wins' | 'server_wins' | 'conflict';
}

export interface SyncResult {
  applied: SyncChange[];
  conflicts: SyncConflict[];
  serverChanges: SyncChange[];
}

// Prisma model names mapped to their database table names
const ENTITY_MODEL_MAP: Record<string, string> = {
  users: 'user',
  user_permissions: 'userPermission',
  categories: 'category',
  menu_items: 'menuItem',
  recipes: 'recipe',
  recipe_ingredients: 'recipeIngredient',
  recipe_steps: 'recipeStep',
  inventory_items: 'inventoryItem',
  stock_movements: 'stockMovement',
  tables: 'table',
  orders: 'order',
  order_items: 'orderItem',
  shifts: 'shift',
  transactions: 'transaction',
  void_records: 'voidRecord',
  discounts: 'discount',
  settings: 'settings',
  payment_method_configs: 'paymentMethodConfig',
};

/**
 * Resolve sync conflicts using last-write-wins strategy.
 *
 * For each incoming change:
 * 1. CREATE: If record doesn't exist on server, create it. If it exists, compare timestamps.
 * 2. UPDATE: Compare updatedAt timestamps. Later timestamp wins.
 * 3. DELETE: Soft-delete or mark as deleted if server record is older.
 */
export function resolveConflicts(
  clientChanges: SyncChange[],
  serverRecords: Map<string, { updatedAt: string }>
): { toApply: SyncChange[]; conflicts: SyncConflict[] } {
  const toApply: SyncChange[] = [];
  const conflicts: SyncConflict[] = [];

  for (const change of clientChanges) {
    const serverRecord = serverRecords.get(`${change.entity}:${change.id}`);

    if (change.action === 'create') {
      if (!serverRecord) {
        // Record doesn't exist on server — apply the create
        toApply.push(change);
      } else {
        // Record already exists — treat as update conflict
        const clientTime = new Date(change.updatedAt).getTime();
        const serverTime = new Date(serverRecord.updatedAt).getTime();

        if (clientTime >= serverTime) {
          toApply.push({ ...change, action: 'update' });
          conflicts.push({
            entity: change.entity,
            id: change.id,
            clientUpdatedAt: change.updatedAt,
            serverUpdatedAt: serverRecord.updatedAt,
            resolution: 'client_wins',
          });
        } else {
          conflicts.push({
            entity: change.entity,
            id: change.id,
            clientUpdatedAt: change.updatedAt,
            serverUpdatedAt: serverRecord.updatedAt,
            resolution: 'server_wins',
          });
        }
      }
    } else if (change.action === 'update') {
      if (!serverRecord) {
        // Server record missing — create it
        toApply.push({ ...change, action: 'create' });
      } else {
        const clientTime = new Date(change.updatedAt).getTime();
        const serverTime = new Date(serverRecord.updatedAt).getTime();

        if (clientTime >= serverTime) {
          toApply.push(change);
        } else {
          conflicts.push({
            entity: change.entity,
            id: change.id,
            clientUpdatedAt: change.updatedAt,
            serverUpdatedAt: serverRecord.updatedAt,
            resolution: 'server_wins',
          });
        }
      }
    } else if (change.action === 'delete') {
      if (serverRecord) {
        const clientTime = new Date(change.updatedAt).getTime();
        const serverTime = new Date(serverRecord.updatedAt).getTime();

        if (clientTime >= serverTime) {
          toApply.push(change);
        } else {
          conflicts.push({
            entity: change.entity,
            id: change.id,
            clientUpdatedAt: change.updatedAt,
            serverUpdatedAt: serverRecord.updatedAt,
            resolution: 'server_wins',
          });
        }
      }
      // If server record doesn't exist, delete is a no-op
    }
  }

  return { toApply, conflicts };
}

/**
 * Get the Prisma model name for a given entity/table name.
 */
export function getPrismaModelName(entityName: string): string | undefined {
  return ENTITY_MODEL_MAP[entityName];
}

/**
 * Get all valid syncable entity names.
 */
export function getSyncableEntities(): string[] {
  return Object.keys(ENTITY_MODEL_MAP);
}
