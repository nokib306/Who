import crypto from 'node:crypto';
import dotenv from 'dotenv';

dotenv.config();

const fallbackSessionSecret = crypto.randomBytes(32).toString('hex');

export const env = {
  port: Number(process.env.PORT || 3000),
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  isTest: process.env.NODE_ENV === 'test' || process.env.VITEST === 'true',
  appUrl: process.env.APP_URL || 'http://localhost:3000',
  databaseUrl: (process.env.DATABASE_URL || '').trim(),
  pgliteDataDir: process.env.PGLITE_DATA_DIR || './.data/fortora-pg',
  sessionSecret: (process.env.SESSION_SECRET || '').trim() || fallbackSessionSecret,
  sessionTtlHours: Math.max(1, Number(process.env.SESSION_TTL_HOURS || 24)),
  cookieSecure: process.env.COOKIE_SECURE === 'true',
  adminBootstrap: {
    email: (process.env.ADMIN_BOOTSTRAP_EMAIL || '').trim().toLowerCase(),
    username: (process.env.ADMIN_BOOTSTRAP_USERNAME || '').trim().toLowerCase(),
    password: process.env.ADMIN_BOOTSTRAP_PASSWORD || '',
    firstName: (process.env.ADMIN_BOOTSTRAP_FIRST_NAME || 'System').trim(),
    lastName: (process.env.ADMIN_BOOTSTRAP_LAST_NAME || 'Administrator').trim(),
  },
};
