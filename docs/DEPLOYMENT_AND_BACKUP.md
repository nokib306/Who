# Production Deployment, Backup & Restoration Guide

Fortora Avex Trade is fully portable and runs independently on any Linux VPS, Docker container, Railway, Render, Fly.io, AWS ECS, or DigitalOcean App Platform instance with PostgreSQL 15+.

## 1. Production Environment Variables

Configure these environment variables on your hosting provider (never commit `.env`):

```env
PORT=3000
NODE_ENV=production
APP_URL=https://trade.yourdomain.com
DATABASE_URL=postgresql://fortora_app:STRONG_PASSWORD@db-host:5432/fortora_avex_trade?sslmode=require
SESSION_SECRET=<64-char-hex-from-openssl-rand-hex-32>
SESSION_TTL_HOURS=24
COOKIE_SECURE=true
ADMIN_BOOTSTRAP_EMAIL=admin@yourdomain.com
ADMIN_BOOTSTRAP_USERNAME=fortora_admin
ADMIN_BOOTSTRAP_PASSWORD=<strong-initial-admin-password>
```

## 2. Production Build & Startup

```bash
npm ci
npm run db:migrate
npm run build
npm run start
```

Place Nginx, Caddy, or a cloud load balancer in front of port `3000` with TLS termination and forward `X-Forwarded-Proto: https` and `X-Forwarded-For`.

## 3. PostgreSQL Backup Instructions

Create compressed custom-format backups using `pg_dump`:

```bash
pg_dump "$DATABASE_URL" \
  --format=custom \
  --no-owner \
  --no-acl \
  --file="fortora_backup_$(date +%Y%m%d_%H%M%S).dump"
```

For plain SQL backups:

```bash
pg_dump "$DATABASE_URL" --no-owner --no-acl > fortora_backup.sql
```

## 4. PostgreSQL Restoration Instructions

To restore a custom-format dump into a target database:

```bash
pg_restore \
  --dbname="$TARGET_DATABASE_URL" \
  --clean \
  --if-exists \
  --no-owner \
  --no-acl \
  fortora_backup_20261218_000000.dump
```

To restore a plain SQL dump:

```bash
psql "$TARGET_DATABASE_URL" -f fortora_backup.sql
```

After restoration, verify schema integrity:
```bash
psql "$TARGET_DATABASE_URL" -c "\dt"
```
