import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'logia-pos-sync-server-secret';

export interface AuthPayload {
  userId: string;
  username: string;
  role: string;
  deviceId: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthPayload;
}

/**
 * JWT verification middleware for sync API endpoints.
 * Validates the Bearer token from the Authorization header.
 * This is the server-side secret, separate from the client-local JWT secret.
 */
export function verifyToken(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: {
        code: 'MISSING_TOKEN',
        message: 'Authorization header with Bearer token is required',
      },
    });
    return;
  }

  const token = authHeader.substring(7);

  try {
    const payload = jwt.verify(token, JWT_SECRET) as AuthPayload;
    req.user = payload;
    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      res.status(401).json({
        error: {
          code: 'TOKEN_EXPIRED',
          message: 'Token has expired. Please re-authenticate.',
        },
      });
      return;
    }

    res.status(401).json({
      error: {
        code: 'INVALID_TOKEN',
        message: 'Token is invalid or malformed',
      },
    });
  }
}

/**
 * Generate a server-side JWT for cloud sync authentication.
 */
export function generateSyncToken(payload: Omit<AuthPayload, 'deviceId'> & { deviceId: string }): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });
}

export { JWT_SECRET };
