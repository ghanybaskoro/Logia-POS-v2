import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { validate, syncPushSchema, syncPullSchema } from '../middleware/validation';
import { verifyToken, AuthenticatedRequest } from '../middleware/auth';
import {
  resolveConflicts,
  getPrismaModelName,
  getSyncableEntities,
  SyncChange,
} from '../services/syncResolver';

/**
 * Sync routes for offline-first data synchronization.
 *
 * POST /sync/push — Client pushes local changes to server
 * POST /sync/pull — Client pulls server changes since last sync
 *
 * All sync operations require authentication via JWT token.
 * Conflict resolution uses last-write-wins with timestamp comparison.
 */
export default function syncRoutes(prisma: PrismaClient): Router {
  const router = Router();

  // All sync routes require authentication
  router.use(verifyToken);

  /**
   * POST /sync/push
   * Client pushes local IndexedDB changes to the PostgreSQL server.
   *
   * Flow:
   * 1. Client sends batch of changes (create/update/delete) with timestamps
   * 2. Server fetches existing records for conflict detection
   * 3. Conflict resolver determines which changes to apply (last-write-wins)
   * 4. Server applies winning changes via Prisma transactions
   * 5. Returns list of applied changes and any conflicts for client awareness
   */
  router.post('/push', validate(syncPushSchema), async (req: AuthenticatedRequest, res) => {
    try {
      const { deviceId, changes } = req.body as {
        deviceId: string;
        lastSyncedAt: string | null;
        changes: SyncChange[];
      };

      if (changes.length === 0) {
        res.status(200).json({
          applied: [],
          conflicts: [],
          syncedAt: new Date().toISOString(),
        });
        return;
      }

      // Validate entity names
      const validEntities = getSyncableEntities();
      const invalidEntities = changes
        .map((c) => c.entity)
        .filter((e) => !validEntities.includes(e));

      if (invalidEntities.length > 0) {
        res.status(422).json({
          error: {
            code: 'INVALID_ENTITY',
            message: `Unknown entities: ${[...new Set(invalidEntities)].join(', ')}`,
          },
        });
        return;
      }

      // Fetch server records for conflict detection
      const serverRecords = new Map<string, { updatedAt: string }>();

      // Group changes by entity for efficient batch lookups
      const changesByEntity = new Map<string, SyncChange[]>();
      for (const change of changes) {
        const existing = changesByEntity.get(change.entity) || [];
        existing.push(change);
        changesByEntity.set(change.entity, existing);
      }

      for (const [entity, entityChanges] of changesByEntity) {
        const modelName = getPrismaModelName(entity);
        if (!modelName) continue;

        const ids = entityChanges.map((c) => c.id);
        const model = (prisma as Record<string, unknown>)[modelName] as {
          findMany: (args: Record<string, unknown>) => Promise<Array<{ id: string; updatedAt?: Date; createdAt?: Date }>>;
        };

        if (model && typeof model.findMany === 'function') {
          const records = await model.findMany({
            where: { id: { in: ids } },
            select: { id: true, updatedAt: true, createdAt: true },
          });

          for (const record of records) {
            const timestamp = record.updatedAt || record.createdAt;
            if (timestamp) {
              serverRecords.set(
                `${entity}:${record.id}`,
                { updatedAt: timestamp.toISOString() }
              );
            }
          }
        }
      }

      // Resolve conflicts
      const { toApply, conflicts } = resolveConflicts(changes, serverRecords);

      // Apply changes in a transaction
      const applied: SyncChange[] = [];
      const syncedAt = new Date();

      await prisma.$transaction(async (tx) => {
        for (const change of toApply) {
          const modelName = getPrismaModelName(change.entity);
          if (!modelName) continue;

          const model = (tx as Record<string, unknown>)[modelName] as {
            create: (args: Record<string, unknown>) => Promise<unknown>;
            update: (args: Record<string, unknown>) => Promise<unknown>;
            delete: (args: Record<string, unknown>) => Promise<unknown>;
          };

          if (!model) continue;

          try {
            if (change.action === 'create' && change.data) {
              await model.create({
                data: {
                  ...change.data,
                  id: change.id,
                  syncStatus: 'synced',
                  syncedAt,
                  deviceId,
                },
              });
              applied.push(change);
            } else if (change.action === 'update' && change.data) {
              await model.update({
                where: { id: change.id },
                data: {
                  ...change.data,
                  syncStatus: 'synced',
                  syncedAt,
                  deviceId,
                },
              });
              applied.push(change);
            } else if (change.action === 'delete') {
              await model.delete({
                where: { id: change.id },
              });
              applied.push(change);
            }
          } catch (err) {
            // Log individual record sync failures but continue with batch
            console.error(
              `[Sync] Failed to ${change.action} ${change.entity}:${change.id}:`,
              err instanceof Error ? err.message : err
            );
          }
        }
      });

      res.status(200).json({
        applied: applied.map((a) => ({
          entity: a.entity,
          action: a.action,
          id: a.id,
        })),
        conflicts: conflicts.map((c) => ({
          entity: c.entity,
          id: c.id,
          resolution: c.resolution,
          serverUpdatedAt: c.serverUpdatedAt,
        })),
        syncedAt: syncedAt.toISOString(),
      });
    } catch (err) {
      console.error('[Sync] Push error:', err);
      res.status(500).json({
        error: {
          type: 'internal_error',
          message: 'Failed to process sync push',
        },
      });
    }
  });

  /**
   * POST /sync/pull
   * Client pulls server changes since their last sync timestamp.
   *
   * Flow:
   * 1. Client sends lastSyncedAt timestamp and optional entity filter
   * 2. Server queries all records updated after that timestamp
   * 3. Returns changes grouped by entity for client to merge into IndexedDB
   */
  router.post('/pull', validate(syncPullSchema), async (req: AuthenticatedRequest, res) => {
    try {
      const { deviceId, lastSyncedAt, entities: requestedEntities } = req.body as {
        deviceId: string;
        lastSyncedAt: string | null;
        entities?: string[];
      };

      const syncableEntities = getSyncableEntities();
      const entitiesToSync = requestedEntities
        ? requestedEntities.filter((e) => syncableEntities.includes(e))
        : syncableEntities;

      const sinceDate = lastSyncedAt ? new Date(lastSyncedAt) : new Date(0);
      const serverChanges: Record<string, Array<Record<string, unknown>>> = {};
      const pullTimestamp = new Date();

      for (const entity of entitiesToSync) {
        const modelName = getPrismaModelName(entity);
        if (!modelName) continue;

        const model = (prisma as Record<string, unknown>)[modelName] as {
          findMany: (args: Record<string, unknown>) => Promise<Array<Record<string, unknown>>>;
        };

        if (model && typeof model.findMany === 'function') {
          // Fetch records updated after lastSyncedAt, excluding changes from the same device
          // to avoid echo (device pulling back its own pushed changes)
          const whereClause: Record<string, unknown> = {};

          // Entities with updatedAt field
          const hasUpdatedAt = ![
            'stock_movements', 'order_items', 'recipe_ingredients',
            'recipe_steps', 'void_records',
          ].includes(entity);

          if (hasUpdatedAt) {
            whereClause.updatedAt = { gt: sinceDate };
          } else {
            whereClause.createdAt = { gt: sinceDate };
          }

          // Exclude records that were synced from this same device
          // (to prevent echo — device pulling back its own changes)
          whereClause.NOT = { deviceId: deviceId, syncedAt: { gt: sinceDate } };

          try {
            const records = await model.findMany({
              where: whereClause,
            });

            if (records.length > 0) {
              serverChanges[entity] = records;
            }
          } catch (err) {
            console.error(
              `[Sync] Failed to pull ${entity}:`,
              err instanceof Error ? err.message : err
            );
          }
        }
      }

      res.status(200).json({
        changes: serverChanges,
        syncedAt: pullTimestamp.toISOString(),
        hasMore: false, // Pagination can be added later for large datasets
      });
    } catch (err) {
      console.error('[Sync] Pull error:', err);
      res.status(500).json({
        error: {
          type: 'internal_error',
          message: 'Failed to process sync pull',
        },
      });
    }
  });

  /**
   * GET /sync/status
   * Get sync status for the authenticated device.
   * Returns last sync timestamps and record counts per entity.
   */
  router.get('/status', async (req: AuthenticatedRequest, res) => {
    try {
      const entityCounts: Record<string, number> = {};
      const syncableEntities = getSyncableEntities();

      for (const entity of syncableEntities) {
        const modelName = getPrismaModelName(entity);
        if (!modelName) continue;

        const model = (prisma as Record<string, unknown>)[modelName] as {
          count: () => Promise<number>;
        };

        if (model && typeof model.count === 'function') {
          try {
            entityCounts[entity] = await model.count();
          } catch {
            entityCounts[entity] = 0;
          }
        }
      }

      res.status(200).json({
        deviceId: req.user!.deviceId,
        entities: entityCounts,
        serverTime: new Date().toISOString(),
      });
    } catch (err) {
      console.error('[Sync] Status error:', err);
      res.status(500).json({
        error: {
          type: 'internal_error',
          message: 'Failed to get sync status',
        },
      });
    }
  });

  return router;
}
