import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { PrismaClient } from '@prisma/client';
import authRoutes from './routes/auth';
import syncRoutes from './routes/sync';

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3001;

// Security headers
app.use(helmet());

// CORS — allow POS client apps to connect
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Body parsing
app.use(express.json({ limit: '10mb' }));

// Health check
app.get('/api/v1/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Route mounts
app.use('/api/v1/auth', authRoutes(prisma));
app.use('/api/v1/sync', syncRoutes(prisma));

// Global error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[Server Error]', err.message);
  res.status(500).json({
    error: {
      type: 'internal_error',
      message: process.env.NODE_ENV === 'production'
        ? 'An internal server error occurred'
        : err.message,
    },
  });
});

// Graceful shutdown
async function shutdown() {
  console.log('[Server] Shutting down...');
  await prisma.$disconnect();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

// Start server
app.listen(PORT, () => {
  console.log(`[Server] Logia POS sync server running on port ${PORT}`);
});

export { app, prisma };
