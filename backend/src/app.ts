import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { attachAuth } from './middleware/auth.ts';
import { apiRateLimiter } from './middleware/rateLimit.ts';
import { errorHandler } from './middleware/errorHandler.ts';
import authRoutes from './modules/auth/auth.routes.ts';
import userRoutes from './modules/users/users.routes.ts';
import adminRoutes from './modules/admin/admin.routes.ts';

export function createApiApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false, // Configured for Vite SPA + inline font styles; iframe embedding controlled below
      frameguard: false, // Allow AI Studio preview iframe while keeping strict API protections
      crossOriginEmbedderPolicy: false,
    }),
  );

  app.use(express.json({ limit: '256kb' }));
  app.use(cookieParser());
  app.use('/api', apiRateLimiter);
  app.use('/api', attachAuth);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'fortora-avex-trade' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/user', userRoutes);
  app.use('/api/admin', adminRoutes);

  app.use('/api', (_req, res) => {
    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: 'API endpoint not found.',
      },
    });
  });

  app.use(errorHandler);
  return app;
}
