import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { validate, loginSchema } from '../middleware/validation';
import { verifyToken, generateSyncToken, AuthenticatedRequest } from '../middleware/auth';

/**
 * Auth routes for cloud sync authentication.
 * EP-001: POST /auth/login — Authenticate for sync access
 * EP-002: POST /auth/verify-pin — Verify cashier PIN
 * Token refresh is handled via re-login with valid credentials.
 */
export default function authRoutes(prisma: PrismaClient): Router {
  const router = Router();

  // EP-001: Cloud login — authenticate user for sync API access
  router.post('/login', validate(loginSchema), async (req, res) => {
    try {
      const { username, password, deviceId } = req.body as {
        username: string;
        password: string;
        deviceId: string;
      };

      const user = await prisma.user.findUnique({
        where: { username },
        include: {
          permissions: {
            select: {
              permissionKey: true,
              granted: true,
            },
          },
        },
      });

      if (!user) {
        res.status(401).json({
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Username or password is incorrect',
          },
        });
        return;
      }

      if (!user.isActive) {
        res.status(403).json({
          error: {
            code: 'ACCOUNT_DEACTIVATED',
            message: 'Account has been deactivated',
          },
        });
        return;
      }

      const passwordValid = await bcrypt.compare(password, user.passwordHash);
      if (!passwordValid) {
        res.status(401).json({
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Username or password is incorrect',
          },
        });
        return;
      }

      // Update last login
      await prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
      });

      // Generate server-side sync token
      const token = generateSyncToken({
        userId: user.id,
        username: user.username,
        role: user.role,
        deviceId,
      });

      res.status(200).json({
        token,
        user: {
          id: user.id,
          username: user.username,
          displayName: user.displayName,
          role: user.role,
          permissions: user.permissions.map((p) => ({
            permissionKey: p.permissionKey,
            granted: p.granted,
          })),
          isActive: user.isActive,
        },
      });
    } catch (err) {
      console.error('[Auth] Login error:', err);
      res.status(500).json({
        error: {
          type: 'internal_error',
          message: 'Failed to process login',
        },
      });
    }
  });

  // EP-002: Verify PIN — used for shift operations
  router.post('/verify-pin', verifyToken, async (req: AuthenticatedRequest, res) => {
    try {
      const { pin } = req.body as { pin: string };

      if (!pin || typeof pin !== 'string') {
        res.status(422).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'PIN is required',
          },
        });
        return;
      }

      const user = await prisma.user.findUnique({
        where: { id: req.user!.userId },
        select: { pin: true },
      });

      if (!user || !user.pin) {
        res.status(401).json({
          error: {
            code: 'INVALID_PIN',
            message: 'PIN is incorrect',
          },
        });
        return;
      }

      // PIN is stored hashed in production; for sync server, compare hashed PIN
      const pinValid = await bcrypt.compare(pin, user.pin);
      if (!pinValid) {
        res.status(401).json({
          error: {
            code: 'INVALID_PIN',
            message: 'PIN is incorrect',
          },
        });
        return;
      }

      res.status(200).json({ verified: true });
    } catch (err) {
      console.error('[Auth] PIN verification error:', err);
      res.status(500).json({
        error: {
          type: 'internal_error',
          message: 'Failed to verify PIN',
        },
      });
    }
  });

  // Token refresh — re-authenticate with current token to get a new one
  router.post('/refresh', verifyToken, async (req: AuthenticatedRequest, res) => {
    try {
      const currentUser = req.user!;

      const user = await prisma.user.findUnique({
        where: { id: currentUser.userId },
        select: { isActive: true },
      });

      if (!user || !user.isActive) {
        res.status(403).json({
          error: {
            code: 'ACCOUNT_DEACTIVATED',
            message: 'Account has been deactivated',
          },
        });
        return;
      }

      const token = generateSyncToken({
        userId: currentUser.userId,
        username: currentUser.username,
        role: currentUser.role,
        deviceId: currentUser.deviceId,
      });

      res.status(200).json({ token });
    } catch (err) {
      console.error('[Auth] Token refresh error:', err);
      res.status(500).json({
        error: {
          type: 'internal_error',
          message: 'Failed to refresh token',
        },
      });
    }
  });

  return router;
}
