# Fortora Avex Trade — Complete Architecture & Implementation Guide

This document explains how every layer of **Fortora Avex Trade** was designed and built—from the PostgreSQL schema and Argon2id security model to the unified Express API and the three React frontend workspaces.

---

## 1. System Overview & Unified Monorepo Structure

Rather than building separate disconnected apps for clients and administrators, Fortora Avex Trade uses **one unified Express + Vite server (`server.ts`)**, **one shared REST API (`/api/*`)**, and **one PostgreSQL database**:

```text
fortora-avex-trade/
├── server.ts                          # Unified HTTP entry point (port 3000)
├── index.html                         # HTML shell + Google Fonts (Plus Jakarta Sans, DM Sans, JetBrains Mono)
├── .env.example                       # Portable environment variable template
├── backend/src/
│   ├── app.ts                         # Express app factory (Helmet, JSON, cookies, rate limiter, routes)
│   ├── config/env.ts                  # Env loader + ephemeral fallback session secret
│   ├── database/
│   │   ├── schema.ts                  # Drizzle PostgreSQL tables, enums, relations, indexes
│   │   ├── client.ts                  # Dual-mode DB client (external PostgreSQL via pg, or local PGlite)
│   │   └── bootstrap.ts               # Role seeding, system_settings defaults, env admin bootstrap
│   ├── middleware/
│   │   ├── auth.ts                    # attachAuth, requireAuth, requireCsrf, requireWorkspaceAccess, requireAdmin
│   │   ├── rateLimit.ts               # Auth & general API rate limiters
│   │   └── errorHandler.ts            # Zod & AppError safe JSON formatting
│   ├── modules/
│   │   ├── auth/auth.routes.ts        # /api/auth/*
│   │   ├── users/users.routes.ts      # /api/user/*
│   │   ├── registrations/registrations.service.ts  # Approval/rejection workflow + audit logging
│   │   └── admin/admin.routes.ts      # /api/admin/*
│   └── utils/
│       ├── crypto.ts                  # Argon2id hashing, SHA-256 token hashing, CSRF & user code generators
│       ├── cookies.ts                 # HttpOnly SameSite=None/Lax cookie utilities
│       └── audit.ts                   # Secret-stripping audit log writer
├── database/
│   ├── drizzle.config.ts              # Drizzle Kit PostgreSQL configuration
│   ├── migrate.ts                     # CLI migration runner
│   ├── migrations/0001_initial.sql    # Versioned SQL DDL migration
│   └── seed/seed.ts                   # CLI sample data seed script
├── frontend/src/
│   ├── App.tsx                        # React Router route map for Public, User, and Admin experiences
│   ├── index.css                      # Tailwind CSS v4 + typography tokens
│   ├── types/index.ts                 # Shared TypeScript domain interfaces
│   ├── services/api.ts                # Fetch wrapper with credentials: 'include' & in-memory CSRF header
│   ├── hooks/
│   │   ├── useAuth.tsx                # Server-backed auth state (never localStorage)
│   │   └── useDemoTrading.tsx         # In-memory Demonstration Mode trading/wallet simulator
│   ├── routes/RouteGuards.tsx         # PublicAuthRedirect, RequireApprovedUser, RequireAdminUser
│   ├── layouts/                       # PublicLayout, UserWorkspaceLayout, AdminWorkspaceLayout
│   ├── components/                    # BrandMark, StatusBadge, DemoChart, ConfirmModal, DemoBanner
│   └── pages/
│       ├── public/                    # RegisterPage, LoginPage, PendingPage, RejectedPage
│       ├── user/                      # 12 User Workspace pages covering all 13 modules
│       └── admin/                     # 7 Administrator Workspace pages
├── tests/
│   ├── api/auth-and-admin.test.ts     # Vitest + Supertest API integration suite
│   └── e2e/flows.spec.ts              # Playwright E2E test suite
└── docs/
    ├── ARCHITECTURE_AND_IMPLEMENTATION.md
    └── DEPLOYMENT_AND_BACKUP.md
```

---

## 2. Database Layer (PostgreSQL + Drizzle ORM)

### 2.1 Dual-Mode PostgreSQL Connectivity (`backend/src/database/client.ts`)
- **Production / Standalone PostgreSQL**: When `DATABASE_URL` is configured, `pg.Pool` connects directly to PostgreSQL and executes SQL migrations from `database/migrations/`.
- **Zero-Config Local / Test Mode**: When `DATABASE_URL` is empty, `@electric-sql/pglite` runs an embedded PostgreSQL engine (persisted to `./.data/fortora-pg` in development, or ephemeral in-memory when running Vitest). Both modes run the exact same `0001_initial.sql` DDL and `drizzle-orm/pg-core` queries.

### 2.2 Core Tables (`backend/src/database/schema.ts`)
1. **`users`**: Stores UUID `id`, unique human-readable `user_code` (`FAT-XXXXXX`), `first_name`, `last_name`, normalized unique `username`, normalized unique `email`, Argon2id `password_hash`, separate `registration_status` (`Pending` | `Approved` | `Rejected`), `account_status` (`Inactive` | `Active` | `Deactivated` | `Suspended`), `kyc_status`, `referral_code`, `referred_by_user_id`, and timestamps.
2. **`roles` & `user_roles`**: RBAC join model (`user`, `admin`) with unique `(user_id, role_id)` constraint and `assigned_by` tracking.
3. **`sessions`**: Server-side sessions storing `token_hash` (SHA-256 of the opaque cookie token—raw tokens are never persisted), `csrf_token`, `ip_address`, `user_agent`, `expires_at`, `revoked_at`, and `last_seen_at`.
4. **`registration_requests`**: Tracks onboarding queue status, `reviewed_by`, `reviewed_at`, `rejection_reason`, `notes`, and `submitted_ip`.
5. **`audit_logs`**: Immutable administrative & security audit trail recording `actor_user_id`, `target_user_id`, `action`, `entity_type`, `entity_id`, sanitized `metadata` JSONB, and `ip_address`.
6. **`kyc_submissions`**: Stores user KYC identity form submissions linked 1:1 with `users`.
7. **`system_settings`**: Key-value JSONB configuration (`registration_policy`, `security_policy`, `platform_notice`).

---

## 3. Authentication, Security & Account Lifecycle

### 3.1 Password Hashing & Session Cookies
- **Argon2id (`backend/src/utils/crypto.ts`)**: Passwords are hashed using `argon2.argon2id` (`memoryCost: 19456`, `timeCost: 2`, `parallelism: 1`).
- **HttpOnly Cookies (`backend/src/utils/cookies.ts`)**: Session tokens are 32 random cryptographic bytes sent exclusively in an `HttpOnly` cookie (`fortora_session`). Over HTTPS proxies, cookies include `Secure; SameSite=None; Partitioned`; over local HTTP, they use `SameSite=Lax`.
- **CSRF Protection (`requireCsrf`)**: Every mutating endpoint (`POST`, `PATCH`, `DELETE`) on authenticated routes requires a matching `X-CSRF-Token` header held only in React/JS memory (never `localStorage`).
- **Audit Sanitization (`backend/src/utils/audit.ts`)**: Strips password, token, secret, and cookie fields before persisting audit records.

### 3.2 Two-Axis Account Status Model
Access control separates onboarding decisions from ongoing account state:
- `Pending` + `Inactive` → Blocked from User Workspace (`/pending` screen only).
- `Rejected` + `Inactive` → Blocked from User Workspace (`/rejected` screen displays recorded rejection reason).
- `Approved` + `Active` → Full User Workspace access.
- `Approved` + `Deactivated` or `Suspended` → Login blocked and all active `sessions` rows immediately marked `revoked_at = now()`.
- **Password Change**: Updating a password via `POST /api/auth/change-password` revokes **all** active sessions for that user and clears the session cookie, forcing fresh authentication.

### 3.3 Initial Administrator Bootstrap
- **Environment Bootstrap**: If `ADMIN_BOOTSTRAP_EMAIL` and `ADMIN_BOOTSTRAP_PASSWORD` are set in `.env`, `bootstrapAdminFromEnv()` creates/updates the initial administrator on server boot or `npm run db:migrate` / `npm run db:seed`.
- **First-Run Claim Form**: When `ADMIN_BOOTSTRAP_PASSWORD` is unset and zero admins exist in `user_roles`, `/admin/login` renders a one-time setup form backed by `POST /api/admin/bootstrap`. Once an admin exists, `POST /api/admin/bootstrap` permanently returns `403 BOOTSTRAP_LOCKED`.

---

## 4. REST API Endpoints

### Public & Session (`/api/auth`)
- `POST /api/auth/register` — Strict Zod validation (rejects injected `role` fields), checks duplicate email/username, creates `Pending` user + `registration_requests` row + audit entry.
- `POST /api/auth/login` — Verifies Argon2id password, checks `portal` role requirement (`admin` vs `user`), enforces `registration_status` and `account_status`, issues session cookie & CSRF token.
- `POST /api/auth/logout` — Revokes current session in PostgreSQL and clears cookie.
- `GET /api/auth/me` — Returns current authenticated user, CSRF token, and `adminBootstrapRequired` flag.
- `POST /api/auth/change-password` — Verifies current password, hashes new password, revokes all active sessions.

### User Workspace (`/api/user`) — Protected by `requireAuth` + `requireWorkspaceAccess`
- `GET /api/user/profile` & `PATCH /api/user/profile` — Reads and updates permitted profile fields (`firstName`, `lastName`, `country`, `phone`, `timezone`).
- `GET /api/user/sessions` & `DELETE /api/user/sessions/:id` — Lists active sessions and lets users revoke other sessions.
- `GET /api/user/kyc` & `POST /api/user/kyc` — Submits and tracks KYC identity verification in PostgreSQL.
- `GET /api/user/referrals` — Returns user's unique referral code and PostgreSQL-tracked referred registrations.

### Administrator Workspace (`/api/admin`) — Protected by `requireAuth` + `requireAdmin`
- `POST /api/admin/bootstrap` — One-time initial admin claim (locked once any admin exists).
- `GET /api/admin/overview` — Live SQL counts (`totalUsers`, `pendingUsers`, `approvedUsers`, `rejectedUsers`, `activeUsers`, `suspendedUsers`, `deactivatedUsers`), recent pending queue, and recent audit logs.
- `GET /api/admin/users` — Paginated, searchable (`q`), filterable (`registrationStatus`, `accountStatus`) user directory.
- `GET /api/admin/users/:id`, `PATCH /api/admin/users/:id`, `DELETE /api/admin/users/:id` — Inspect individual profiles, edit permitted fields/KYC status, or delete accounts (prevents self-delete or deleting the last admin).
- `GET /api/admin/registrations` — Filterable registration queue (`Pending`, `Approved`, `Rejected`, `All`).
- `POST /api/admin/registrations/:id/approve` & `POST /api/admin/registrations/:id/reject` — Approves (activating account) or rejects (requiring `rejectionReason`, revoking sessions) and writes audit logs.
- `POST /api/admin/users/:id/activate`, `/deactivate`, `/suspend` — Account lifecycle controls (activation enforces prior registration approval; deactivation/suspension immediately revoke active sessions).
- `GET /api/admin/audit-logs` — Paginated, filterable audit feed.
- `GET /api/admin/settings` & `PATCH /api/admin/settings` — Persists registration policy, session TTL, and demonstration notice settings.

---

## 5. Frontend Architecture & Demonstration Mode Boundary

### 5.1 Layouts & Route Guards
- **`PublicLayout`**: Clean 3-zone header for `/login`, `/register`, `/pending`, `/rejected`, and `/admin/login`.
- **`UserWorkspaceLayout`**: Responsive 256px sidebar + mobile drawer grouping all 13 requested modules cleanly (`Dashboard`, `Self Trading`, `AI Trading Bots`, `Copy Trading`, `Investments`, `Sectors`, `Stocks & ETFs`, `Wallet & Transfers`, `Transactions`, `Identity / KYC`, `Referrals`, `Account Settings`).
- **`AdminWorkspaceLayout`**: Dedicated governance navigation (`Overview`, `User Management`, `Registration Requests`, `Activity Logs`, `Settings`).
- **`RouteGuards.tsx`**: Redirects unauthenticated, pending, rejected, suspended, deactivated, or non-admin users away from restricted routes before rendering workspace UI.

### 5.2 Honest Demonstration Mode (`useDemoTrading.tsx`)
Until external brokerage, custody, and payment rails are integrated:
- Market quotes, SVG price charts (`DemoChart.tsx`), Self Trading orders, AI Trading Bots, Copy Trading allocations, Managed Investment plans, Wallet Deposits/Withdrawals, and Transaction history operate in **in-memory Demonstration Mode** with explicit disclosure banners (`DemoBanner.tsx`).
- No simulated balances or returns are stored in PostgreSQL as verified financial records, and no guaranteed returns are advertised.

---

## 6. Verification & Testing

- **API Integration Tests (`tests/api/auth-and-admin.test.ts`)**: Executed via `npm test` (Vitest + Supertest) against an isolated in-memory PostgreSQL instance, verifying registration, duplicate rejection, privilege-escalation blocking, pending workspace blocking, one-time admin bootstrap, approval/rejection workflows, suspension session revocation, password-change session invalidation, and secret-free audit logs.
- **End-to-End Specs (`tests/e2e/flows.spec.ts`)**: Playwright suite covering route protection redirects and registration form validation.
- **Type & Build Checks**: `npm run lint` (`tsc --noEmit`) and `npm run build` (`vite build`) verify strict TypeScript safety and production bundling.
