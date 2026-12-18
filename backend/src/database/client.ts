import fs from 'node:fs';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres';
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite';
import { Pool } from 'pg';
import * as schema from './schema.ts';
import { env } from '../config/env.ts';

export type AppDatabase = ReturnType<typeof drizzlePg<typeof schema>>;

let dbInstance: AppDatabase | null = null;
let pgPool: Pool | null = null;
let pgliteClient: PGlite | null = null;
let initPromise: Promise<AppDatabase> | null = null;

async function runSqlMigrations(executeSql: (sql: string) => Promise<void>) {
  const migrationsDir = path.resolve(process.cwd(), 'database', 'migrations');
  if (!fs.existsSync(migrationsDir)) return;
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();
  for (const file of files) {
    const sqlContent = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    await executeSql(sqlContent);
  }
}

export async function getDb(): Promise<AppDatabase> {
  if (dbInstance) return dbInstance;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    if (env.databaseUrl) {
      pgPool = new Pool({
        connectionString: env.databaseUrl,
        max: 15,
        connectionTimeoutMillis: 15000,
      });
      pgPool.on('error', (err) => {
        console.error('Unexpected PostgreSQL pool error:', err);
      });
      await runSqlMigrations(async (sql) => {
        await pgPool!.query(sql);
      });
      dbInstance = drizzlePg(pgPool, { schema });
      return dbInstance;
    }

    if (env.isTest) {
      pgliteClient = new PGlite();
    } else {
      const dataDir = path.resolve(process.cwd(), env.pgliteDataDir);
      fs.mkdirSync(dataDir, { recursive: true });
      pgliteClient = new PGlite(dataDir);
    }

    await runSqlMigrations(async (sql) => {
      await pgliteClient!.exec(sql);
    });

    dbInstance = drizzlePglite(pgliteClient, { schema }) as unknown as AppDatabase;
    return dbInstance;
  })();

  return initPromise;
}

export async function closeDb(): Promise<void> {
  if (pgPool) {
    await pgPool.end();
    pgPool = null;
  }
  if (pgliteClient) {
    await pgliteClient.close();
    pgliteClient = null;
  }
  dbInstance = null;
  initPromise = null;
}
