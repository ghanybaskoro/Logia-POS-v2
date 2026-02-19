import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { z } from 'zod';

/**
 * Zod validation middleware factory.
 * Validates request body, query, or params against a Zod schema.
 */
export function validate(schema: ZodSchema, source: 'body' | 'query' | 'params' = 'body') {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const data = schema.parse(req[source]);
      // Replace the source with parsed/validated data
      (req as Record<string, unknown>)[source] = data;
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        res.status(422).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Request validation failed',
            details: err.errors.map((e) => ({
              field: e.path.join('.'),
              message: e.message,
              code: e.code,
            })),
          },
        });
        return;
      }
      next(err);
    }
  };
}

// ─── Sync API Schemas ───

export const loginSchema = z.object({
  username: z.string().min(1, 'Username is required').max(100),
  password: z.string().min(1, 'Password is required'),
  deviceId: z.string().min(1, 'Device ID is required').max(100),
});

export const syncPushSchema = z.object({
  deviceId: z.string().min(1).max(100),
  lastSyncedAt: z.string().datetime().nullable(),
  changes: z.array(z.object({
    entity: z.string().min(1),
    action: z.enum(['create', 'update', 'delete']),
    id: z.string().uuid(),
    data: z.record(z.unknown()).nullable(),
    updatedAt: z.string().datetime(),
  })),
});

export const syncPullSchema = z.object({
  deviceId: z.string().min(1).max(100),
  lastSyncedAt: z.string().datetime().nullable(),
  entities: z.array(z.string()).optional(),
});
