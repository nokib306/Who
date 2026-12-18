# Fortora Avex Trade

Full-stack multi-workspace fintech and trading platform built with React 19, TypeScript, Tailwind CSS, Express, Drizzle ORM, PostgreSQL, and Argon2id server-side authentication.

## Architecture Overview

Fortora Avex Trade unifies three distinct experiences on one shared backend and PostgreSQL database:

1. **Public Authentication** (`/register`, `/login`, `/pending`, `/rejected`)
2. **User Workspace** (`/dashboard`, `/trading`, `/bots`, `/copy-trading`, `/investments`, `/sectors`, `/instruments`, `/wallet`, `/transactions`, `/kyc`, `/referrals`, `/settings`)
3. **Administrator Workspace** (`/admin/login`, `/admin/overview`, `/admin/users`, `/admin/users/:id`, `/admin/registrations`, `/admin/activity-logs`, `/admin/settings`)

> **Demonstration Mode Notice:** Trading execution, bot allocations, copy trading, managed investment projections, and wallet deposit/withdrawal workflows operate in clearly labelled Demonstration Mode until live brokerage and custody integrations are connected. Account registration, approval workflows, RBAC, KYC submissions, referrals, session management, and audit logs are persisted in PostgreSQL.

## Repository Structure

```text
fortora-avex-trade/
├── frontend/src/
│   ├── components/         # BrandMark, StatusBadge, DemoChart, ConfirmModal, DemoBanner
│   ├── layouts/            # PublicLayout, UserWorkspaceLayout, AdminWorkspaceLayout
│   ├── pages/
│   │   ├── public/         # RegisterPage, LoginPage, PendingPage, RejectedPage
│   │   ├── user/           # Dashboard, SelfTrading, Bots, CopyTrading, Investments, Sectors, Instruments, Wallet, Transactions, KYC, Referrals, Settings
│   │   └── admin/          # AdminLogin, Overview, Users, UserDetail, Registrations, AuditLogs, Settings
│   ├── hooks/              # useAuth, useDemoTrading
│   ├── services/           # Typed fetch wrapper with CSRF handling
│   ├── routes/             # RequireApprovedUser, RequireAdminUser, PublicAuthRedirect
│   └── types/              # Shared TypeScript interfaces
├── backend/src/
│   ├── config/             # Environment configuration
│   ├── database/           # Drizzle schema, PostgreSQL/PGlite client, bootstrap
│   ├── middleware/         # Auth, RBAC, CSRF, rate limiting, safe error handler
│   ├── modules/
│   │   ├── auth/           # /api/auth/*
│   │   ├── users/          # /api/user/*
│   │   ├── registrations/  # Registration approval/rejection service
│   │   └── admin/          # /api/admin/*
│   ├── utils/              # Argon2id crypto, HttpOnly cookies, audit logger
│   └── app.ts              # Express API application
├── database/
│   ├── drizzle.config.ts   # Drizzle Kit configuration
│   ├── migrate.ts          # Migration runner
│   ├── migrations/         # Versioned SQL migrations (0001_initial.sql)
│   └── seed/               # Standalone seed script
├── tests/
│   ├── api/                # Vitest + Supertest integration tests
│   └── e2e/                # Playwright end-to-end specs
├── docs/
│   └── DEPLOYMENT_AND_BACKUP.md
├── server.ts               # Express + Vite unified server (port 3000)
├── .env.example
└── package.json
```

## Local Development in VS Code

### Prerequisites
- Node.js 22+
- PostgreSQL 15+ (optional in local dev—if `DATABASE_URL` is omitted, the app runs an embedded local PostgreSQL instance via `@electric-sql/pglite` persisted under `./.data/fortora-pg`)

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
```bash
cp .env.example .env
```
Edit `.env`:
- For standalone PostgreSQL: set `DATABASE_URL="postgresql://postgres:your_password@localhost:5432/fortora_avex_trade"`.
- Set `SESSION_SECRET` to a random 64-character hex string (`openssl rand -hex 32`).
- Optionally set `ADMIN_BOOTSTRAP_EMAIL`, `ADMIN_BOOTSTRAP_USERNAME`, and `ADMIN_BOOTSTRAP_PASSWORD` to automatically provision the initial administrator on startup. (If omitted, visit `/admin/login` on first run to claim the initial administrator account via the one-time setup form.)

### 3. Run Database Migrations & Seed
```bash
npm run db:migrate
```
To populate sample users (`Pending`, `Approved`, `Rejected`, `Suspended`), set `SEED_DEMO_PASSWORD` in `.env` and run:
```bash
npm run db:seed
```

### 4. Start Development Server
```bash
npm run dev
```
Open `http://localhost:3000` in your browser.

### 5. Run Verification & Tests
```bash
npm run lint
npm run build
npm test
```

## Production Build & Start
```bash
npm run build
npm run start
```
See `docs/ARCHITECTURE_AND_IMPLEMENTATION.md` for a full breakdown of how each layer was built, and `docs/DEPLOYMENT_AND_BACKUP.md` for independent hosting, SSL/cookie configuration, and PostgreSQL backup/restore instructions.
