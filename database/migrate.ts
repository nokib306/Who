import { getDb, closeDb } from '../backend/src/database/client.ts';
import { ensureRolesAndSettings } from '../backend/src/database/bootstrap.ts';

async function main() {
  console.log('Running Fortora Avex Trade PostgreSQL migrations...');
  await getDb();
  await ensureRolesAndSettings();
  console.log('PostgreSQL migrations and core roles completed successfully.');
  await closeDb();
}

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
