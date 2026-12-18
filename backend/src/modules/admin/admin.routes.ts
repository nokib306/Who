import { Router } from 'express';
import { and, desc, eq, ilike, isNull, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '../../database/client.ts';
import { ensureBootstrapped, ensureRolesAndSettings, hasAnyAdmin } from '../../database/bootstrap.ts';
import {
  auditLogs,
  kycSubmissions,
  registrationRequests,
  roles,
  sessions,
  systemSettings,
  userRoles,
  users,
} from '../../database/schema.ts';
import { env } from '../../config/env.ts';
import {
  generateCsrfToken,
  generateReferralCode,
  generateSessionToken,
  generateUserCode,
  hashPassword,
  hashSessionToken,
} from '../../utils/crypto.ts';
import { getClientIp, setSessionCookie } from '../../utils/cookies.ts';
import { recordAuditLog } from '../../utils/audit.ts';
import {
  type AuthRequest,
  requireAdmin,
  requireAuth,
  requireCsrf,
} from '../../middleware/auth.ts';
import { authRateLimiter } from '../../middleware/rateLimit.ts';
import { AppError } from '../../middleware/errorHandler.ts';
import {
  approveRegistration,
  listRegistrations,
  rejectRegistration,
} from '../registrations/registrations.service.ts';

const router = Router();

const uuidSchema = z.string().uuid('Invalid record identifier.');

const bootstrapAdminSchema = z
  .object({
    firstName: z.string().trim().min(1).max(80),
    lastName: z.string().trim().min(1).max(80),
    username: z
      .string()
      .trim()
      .toLowerCase()
      .min(3)
      .max(32)
      .regex(/^[a-z0-9_]+$/, 'Username may only contain letters, numbers, and underscores.'),
    email: z.string().trim().toLowerCase().email().max(255),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .max(128)
      .regex(/[A-Z]/, 'Password must include an uppercase letter.')
      .regex(/[a-z]/, 'Password must include a lowercase letter.')
      .regex(/[0-9]/, 'Password must include a number.'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

const adminUpdateUserSchema = z
  .object({
    firstName: z.string().trim().min(1).max(80).optional(),
    lastName: z.string().trim().min(1).max(80).optional(),
    country: z.string().trim().max(80).optional(),
    phone: z.string().trim().max(40).optional(),
    timezone: z.string().trim().min(1).max(64).optional(),
    kycStatus: z
      .enum(['Not Submitted', 'Pending Review', 'Verified', 'Requires Action'])
      .optional(),
  })
  .strict();

const rejectSchema = z.object({
  rejectionReason: z.string().trim().min(3, 'Please provide a rejection reason.').max(500),
});

const approveSchema = z.object({
  notes: z.string().trim().max(500).optional(),
});

const settingsPatchSchema = z.object({
  allowPublicRegistration: z.boolean().optional(),
  requireAdminApproval: z.boolean().optional(),
  bannerEnabled: z.boolean().optional(),
  bannerMessage: z.string().trim().max(400).optional(),
  sessionTtlHours: z.number().int().min(1).max(168).optional(),
});

// One-time First-Run Admin Claim (strictly locked once any admin exists or env admin password is set)
router.post('/bootstrap', authRateLimiter, async (req: AuthRequest, res, next) => {
  try {
    await ensureBootstrapped();
    if (env.adminBootstrap.password) {
      throw new AppError(
        403,
        'BOOTSTRAP_LOCKED',
        'Environment-configured administrator bootstrap is active.',
      );
    }

    const adminExists = await hasAnyAdmin();
    if (adminExists) {
      throw new AppError(
        403,
        'BOOTSTRAP_LOCKED',
        'An administrator account has already been configured.',
      );
    }

    const input = bootstrapAdminSchema.parse(req.body);
    const db = await getDb();

    const dup = await db
      .select({ id: users.id })
      .from(users)
      .where(or(eq(users.email, input.email), eq(users.username, input.username)))
      .limit(1);
    if (dup.length > 0) {
      throw new AppError(409, 'USER_EXISTS', 'Email or username is already registered.');
    }

    const { userRoleId, adminRoleId } = await ensureRolesAndSettings();
    const passwordHash = await hashPassword(input.password);

    const inserted = await db
      .insert(users)
      .values({
        userCode: generateUserCode(),
        firstName: input.firstName,
        lastName: input.lastName,
        username: input.username,
        email: input.email,
        passwordHash,
        registrationStatus: 'Approved',
        accountStatus: 'Active',
        kycStatus: 'Verified',
        referralCode: generateReferralCode(input.username),
        lastLoginAt: new Date(),
      })
      .returning();

    const adminUser = inserted[0];
    await db.insert(userRoles).values([
      { userId: adminUser.id, roleId: userRoleId, assignedBy: adminUser.id },
      { userId: adminUser.id, roleId: adminRoleId, assignedBy: adminUser.id },
    ]);

    await recordAuditLog({
      actorUserId: adminUser.id,
      targetUserId: adminUser.id,
      action: 'ADMIN_BOOTSTRAPPED',
      entityType: 'user',
      entityId: adminUser.id,
      metadata: { source: 'first_run_setup', username: adminUser.username },
      ipAddress: getClientIp(req),
    });

    const rawToken = generateSessionToken();
    const csrfToken = generateCsrfToken();
    const expiresAt = new Date(Date.now() + env.sessionTtlHours * 60 * 60 * 1000);
    await db.insert(sessions).values({
      userId: adminUser.id,
      tokenHash: hashSessionToken(rawToken),
      csrfToken,
      ipAddress: getClientIp(req),
      userAgent: (req.headers['user-agent'] || '').slice(0, 500),
      expiresAt,
    });
    setSessionCookie(req, res, rawToken, expiresAt);

    res.status(201).json({
      message: 'Initial administrator account created.',
      csrfToken,
      user: {
        id: adminUser.id,
        userCode: adminUser.userCode,
        firstName: adminUser.firstName,
        lastName: adminUser.lastName,
        username: adminUser.username,
        email: adminUser.email,
        registrationStatus: adminUser.registrationStatus,
        accountStatus: adminUser.accountStatus,
        roles: ['user', 'admin'],
      },
    });
  } catch (err) {
    next(err);
  }
});

// Every endpoint below strictly requires authenticated active admin
router.use(requireAuth, requireAdmin);

router.get('/overview', async (_req: AuthRequest, res, next) => {
  try {
    const db = await getDb();

    const statsRows = await db
      .select({
        totalUsers: sql<number>`count(*)::int`,
        pendingUsers: sql<number>`count(*) filter (where ${users.registrationStatus} = 'Pending')::int`,
        approvedUsers: sql<number>`count(*) filter (where ${users.registrationStatus} = 'Approved')::int`,
        rejectedUsers: sql<number>`count(*) filter (where ${users.registrationStatus} = 'Rejected')::int`,
        activeUsers: sql<number>`count(*) filter (where ${users.accountStatus} = 'Active')::int`,
        suspendedUsers: sql<number>`count(*) filter (where ${users.accountStatus} = 'Suspended')::int`,
        deactivatedUsers: sql<number>`count(*) filter (where ${users.accountStatus} = 'Deactivated')::int`,
      })
      .from(users);

    const recentPending = await listRegistrations({ status: 'Pending', page: 1, pageSize: 5 });

    const recentLogs = await db
      .select({
        id: auditLogs.id,
        action: auditLogs.action,
        entityType: auditLogs.entityType,
        entityId: auditLogs.entityId,
        metadata: auditLogs.metadata,
        ipAddress: auditLogs.ipAddress,
        createdAt: auditLogs.createdAt,
        actorUserId: auditLogs.actorUserId,
        targetUserId: auditLogs.targetUserId,
      })
      .from(auditLogs)
      .orderBy(desc(auditLogs.createdAt))
      .limit(8);

    res.json({
      stats: statsRows[0] || {
        totalUsers: 0,
        pendingUsers: 0,
        approvedUsers: 0,
        rejectedUsers: 0,
        activeUsers: 0,
        suspendedUsers: 0,
        deactivatedUsers: 0,
      },
      recentPending: recentPending.items,
      recentAuditLogs: recentLogs,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/users', async (req: AuthRequest, res, next) => {
  try {
    const db = await getDb();
    const page = Math.max(1, Number(req.query.page || 1));
    const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize || 20)));
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const regFilter =
      typeof req.query.registrationStatus === 'string' ? req.query.registrationStatus : '';
    const acctFilter =
      typeof req.query.accountStatus === 'string' ? req.query.accountStatus : '';

    const conditions = [];
    if (q) {
      const term = `%${q}%`;
      conditions.push(
        or(
          ilike(users.userCode, term),
          ilike(users.firstName, term),
          ilike(users.lastName, term),
          ilike(users.username, term),
          ilike(users.email, term),
        ),
      );
    }
    if (['Pending', 'Approved', 'Rejected'].includes(regFilter)) {
      conditions.push(eq(users.registrationStatus, regFilter as 'Pending' | 'Approved' | 'Rejected'));
    }
    if (['Inactive', 'Active', 'Deactivated', 'Suspended'].includes(acctFilter)) {
      conditions.push(
        eq(users.accountStatus, acctFilter as 'Inactive' | 'Active' | 'Deactivated' | 'Suspended'),
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const offset = (page - 1) * pageSize;

    const totalRows = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(users)
      .where(whereClause);

    const rows = await db
      .select({
        id: users.id,
        userCode: users.userCode,
        firstName: users.firstName,
        lastName: users.lastName,
        username: users.username,
        email: users.email,
        registrationStatus: users.registrationStatus,
        accountStatus: users.accountStatus,
        kycStatus: users.kycStatus,
        country: users.country,
        lastLoginAt: users.lastLoginAt,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      })
      .from(users)
      .where(whereClause)
      .orderBy(desc(users.createdAt))
      .limit(pageSize)
      .offset(offset);

    // Fetch roles for returned users
    const allRoleLinks = await db
      .select({
        userId: userRoles.userId,
        roleName: roles.name,
      })
      .from(userRoles)
      .innerJoin(roles, eq(userRoles.roleId, roles.id));

    const roleMap = new Map<string, string[]>();
    for (const link of allRoleLinks) {
      const list = roleMap.get(link.userId) || [];
      list.push(link.roleName);
      roleMap.set(link.userId, list);
    }

    res.json({
      items: rows.map((u) => ({
        ...u,
        roles: roleMap.get(u.id) || ['user'],
      })),
      total: totalRows[0]?.count ?? 0,
      page,
      pageSize,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/users/:id', async (req: AuthRequest, res, next) => {
  try {
    const id = uuidSchema.parse(req.params.id);
    const db = await getDb();

    const userRows = await db.select().from(users).where(eq(users.id, id)).limit(1);
    if (userRows.length === 0) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User account not found.');
    }
    const u = userRows[0];

    const roleRows = await db
      .select({ name: roles.name })
      .from(userRoles)
      .innerJoin(roles, eq(userRoles.roleId, roles.id))
      .where(eq(userRoles.userId, u.id));

    const regRows = await db
      .select()
      .from(registrationRequests)
      .where(eq(registrationRequests.userId, u.id))
      .limit(1);

    const kycRows = await db
      .select()
      .from(kycSubmissions)
      .where(eq(kycSubmissions.userId, u.id))
      .limit(1);

    const activeSessions = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(sessions)
      .where(and(eq(sessions.userId, u.id), isNull(sessions.revokedAt)));

    const userLogs = await db
      .select()
      .from(auditLogs)
      .where(or(eq(auditLogs.targetUserId, u.id), eq(auditLogs.actorUserId, u.id)))
      .orderBy(desc(auditLogs.createdAt))
      .limit(15);

    res.json({
      user: {
        id: u.id,
        userCode: u.userCode,
        firstName: u.firstName,
        lastName: u.lastName,
        username: u.username,
        email: u.email,
        registrationStatus: u.registrationStatus,
        accountStatus: u.accountStatus,
        kycStatus: u.kycStatus,
        country: u.country || '',
        phone: u.phone || '',
        timezone: u.timezone || 'UTC',
        referralCode: u.referralCode,
        roles: roleRows.map((r) => r.name),
        activeSessions: activeSessions[0]?.count ?? 0,
        lastLoginAt: u.lastLoginAt,
        createdAt: u.createdAt,
        updatedAt: u.updatedAt,
      },
      registrationRequest: regRows[0] || null,
      kycSubmission: kycRows[0] || null,
      auditLogs: userLogs,
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:id', requireCsrf, async (req: AuthRequest, res, next) => {
  try {
    const id = uuidSchema.parse(req.params.id);
    const input = adminUpdateUserSchema.parse(req.body);
    const db = await getDb();

    const existing = await db.select().from(users).where(eq(users.id, id)).limit(1);
    if (existing.length === 0) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User account not found.');
    }

    const updated = await db
      .update(users)
      .set({
        ...(input.firstName !== undefined ? { firstName: input.firstName } : {}),
        ...(input.lastName !== undefined ? { lastName: input.lastName } : {}),
        ...(input.country !== undefined ? { country: input.country } : {}),
        ...(input.phone !== undefined ? { phone: input.phone } : {}),
        ...(input.timezone !== undefined ? { timezone: input.timezone } : {}),
        ...(input.kycStatus !== undefined ? { kycStatus: input.kycStatus } : {}),
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .returning();

    if (input.kycStatus !== undefined) {
      await db
        .update(kycSubmissions)
        .set({ status: input.kycStatus, updatedAt: new Date() })
        .where(eq(kycSubmissions.userId, id));
    }

    await recordAuditLog({
      actorUserId: req.authUser!.id,
      targetUserId: id,
      action: 'USER_UPDATED',
      entityType: 'user',
      entityId: id,
      metadata: { updatedFields: Object.keys(input) },
      ipAddress: getClientIp(req),
    });

    const u = updated[0];
    res.json({
      message: 'User record updated.',
      user: {
        id: u.id,
        userCode: u.userCode,
        firstName: u.firstName,
        lastName: u.lastName,
        username: u.username,
        email: u.email,
        registrationStatus: u.registrationStatus,
        accountStatus: u.accountStatus,
        kycStatus: u.kycStatus,
        country: u.country || '',
        phone: u.phone || '',
        timezone: u.timezone || 'UTC',
      },
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/users/:id', requireCsrf, async (req: AuthRequest, res, next) => {
  try {
    const id = uuidSchema.parse(req.params.id);
    if (id === req.authUser!.id) {
      throw new AppError(400, 'CANNOT_DELETE_SELF', 'You cannot delete your own administrator account.');
    }

    const db = await getDb();
    const targetRows = await db.select().from(users).where(eq(users.id, id)).limit(1);
    if (targetRows.length === 0) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User account not found.');
    }
    const target = targetRows[0];

    // Prevent deleting the last admin
    const targetRoles = await db
      .select({ name: roles.name })
      .from(userRoles)
      .innerJoin(roles, eq(userRoles.roleId, roles.id))
      .where(eq(userRoles.userId, id));
    if (targetRoles.some((r) => r.name === 'admin')) {
      const adminCount = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(userRoles)
        .innerJoin(roles, eq(userRoles.roleId, roles.id))
        .where(eq(roles.name, 'admin'));
      if ((adminCount[0]?.count ?? 0) <= 1) {
        throw new AppError(400, 'LAST_ADMIN', 'Cannot delete the only administrator account.');
      }
    }

    await recordAuditLog({
      actorUserId: req.authUser!.id,
      targetUserId: null,
      action: 'USER_DELETED',
      entityType: 'user',
      entityId: target.id,
      metadata: {
        deletedUserCode: target.userCode,
        deletedUsername: target.username,
        deletedEmail: target.email,
      },
      ipAddress: getClientIp(req),
    });

    await db.delete(users).where(eq(users.id, id));
    res.json({ message: `User ${target.userCode} deleted.` });
  } catch (err) {
    next(err);
  }
});

router.get('/registrations', async (req: AuthRequest, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize || 20)));
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;

    const result = await listRegistrations({ status, q, page, pageSize });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/registrations/:id/approve', requireCsrf, async (req: AuthRequest, res, next) => {
  try {
    const id = uuidSchema.parse(req.params.id);
    const body = approveSchema.parse(req.body || {});
    const updatedUser = await approveRegistration({
      idOrUserId: id,
      adminUserId: req.authUser!.id,
      notes: body.notes,
      ipAddress: getClientIp(req),
    });

    res.json({
      message: `Registration for ${updatedUser.userCode} approved and account activated.`,
      user: {
        id: updatedUser.id,
        userCode: updatedUser.userCode,
        registrationStatus: updatedUser.registrationStatus,
        accountStatus: updatedUser.accountStatus,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/registrations/:id/reject', requireCsrf, async (req: AuthRequest, res, next) => {
  try {
    const id = uuidSchema.parse(req.params.id);
    const body = rejectSchema.parse(req.body);
    const updatedUser = await rejectRegistration({
      idOrUserId: id,
      adminUserId: req.authUser!.id,
      rejectionReason: body.rejectionReason,
      ipAddress: getClientIp(req),
    });

    res.json({
      message: `Registration for ${updatedUser.userCode} rejected.`,
      user: {
        id: updatedUser.id,
        userCode: updatedUser.userCode,
        registrationStatus: updatedUser.registrationStatus,
        accountStatus: updatedUser.accountStatus,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/users/:id/activate', requireCsrf, async (req: AuthRequest, res, next) => {
  try {
    const id = uuidSchema.parse(req.params.id);
    const db = await getDb();

    const rows = await db.select().from(users).where(eq(users.id, id)).limit(1);
    if (rows.length === 0) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User account not found.');
    }
    const user = rows[0];

    if (user.registrationStatus !== 'Approved') {
      throw new AppError(
        400,
        'APPROVAL_REQUIRED',
        'An administrator must explicitly approve this registration before activating the account.',
      );
    }

    await db
      .update(users)
      .set({ accountStatus: 'Active', updatedAt: new Date() })
      .where(eq(users.id, id));

    await recordAuditLog({
      actorUserId: req.authUser!.id,
      targetUserId: id,
      action: 'ACCOUNT_ACTIVATED',
      entityType: 'user',
      entityId: id,
      metadata: { userCode: user.userCode, previousStatus: user.accountStatus },
      ipAddress: getClientIp(req),
    });

    res.json({ message: `Account ${user.userCode} activated.`, accountStatus: 'Active' });
  } catch (err) {
    next(err);
  }
});

router.post('/users/:id/deactivate', requireCsrf, async (req: AuthRequest, res, next) => {
  try {
    const id = uuidSchema.parse(req.params.id);
    if (id === req.authUser!.id) {
      throw new AppError(400, 'CANNOT_DEACTIVATE_SELF', 'You cannot deactivate your own account.');
    }

    const db = await getDb();
    const rows = await db.select().from(users).where(eq(users.id, id)).limit(1);
    if (rows.length === 0) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User account not found.');
    }
    const user = rows[0];

    const now = new Date();
    await db
      .update(users)
      .set({ accountStatus: 'Deactivated', updatedAt: now })
      .where(eq(users.id, id));

    await db
      .update(sessions)
      .set({ revokedAt: now })
      .where(and(eq(sessions.userId, id), isNull(sessions.revokedAt)));

    await recordAuditLog({
      actorUserId: req.authUser!.id,
      targetUserId: id,
      action: 'ACCOUNT_DEACTIVATED',
      entityType: 'user',
      entityId: id,
      metadata: { userCode: user.userCode, previousStatus: user.accountStatus },
      ipAddress: getClientIp(req),
    });

    res.json({ message: `Account ${user.userCode} deactivated.`, accountStatus: 'Deactivated' });
  } catch (err) {
    next(err);
  }
});

router.post('/users/:id/suspend', requireCsrf, async (req: AuthRequest, res, next) => {
  try {
    const id = uuidSchema.parse(req.params.id);
    if (id === req.authUser!.id) {
      throw new AppError(400, 'CANNOT_SUSPEND_SELF', 'You cannot suspend your own account.');
    }

    const db = await getDb();
    const rows = await db.select().from(users).where(eq(users.id, id)).limit(1);
    if (rows.length === 0) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User account not found.');
    }
    const user = rows[0];

    const now = new Date();
    await db
      .update(users)
      .set({ accountStatus: 'Suspended', updatedAt: now })
      .where(eq(users.id, id));

    await db
      .update(sessions)
      .set({ revokedAt: now })
      .where(and(eq(sessions.userId, id), isNull(sessions.revokedAt)));

    await recordAuditLog({
      actorUserId: req.authUser!.id,
      targetUserId: id,
      action: 'ACCOUNT_SUSPENDED',
      entityType: 'user',
      entityId: id,
      metadata: { userCode: user.userCode, previousStatus: user.accountStatus },
      ipAddress: getClientIp(req),
    });

    res.json({ message: `Account ${user.userCode} suspended.`, accountStatus: 'Suspended' });
  } catch (err) {
    next(err);
  }
});

router.get('/audit-logs', async (req: AuthRequest, res, next) => {
  try {
    const db = await getDb();
    const page = Math.max(1, Number(req.query.page || 1));
    const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize || 25)));
    const actionFilter = typeof req.query.action === 'string' ? req.query.action.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    const conditions = [];
    if (actionFilter && actionFilter !== 'ALL') {
      conditions.push(eq(auditLogs.action, actionFilter));
    }
    if (q) {
      const term = `%${q}%`;
      conditions.push(
        or(
          ilike(auditLogs.action, term),
          ilike(auditLogs.entityType, term),
          ilike(auditLogs.entityId, term),
        ),
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const offset = (page - 1) * pageSize;

    const totalRows = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(auditLogs)
      .where(whereClause);

    const logs = await db
      .select()
      .from(auditLogs)
      .where(whereClause)
      .orderBy(desc(auditLogs.createdAt))
      .limit(pageSize)
      .offset(offset);

    // Enrich with actor/target userCodes without leaking sensitive info
    const allUsers = await db
      .select({
        id: users.id,
        userCode: users.userCode,
        username: users.username,
      })
      .from(users);
    const userMap = new Map(allUsers.map((u) => [u.id, u]));

    res.json({
      items: logs.map((l) => ({
        ...l,
        actor: l.actorUserId ? userMap.get(l.actorUserId) || null : null,
        target: l.targetUserId ? userMap.get(l.targetUserId) || null : null,
      })),
      total: totalRows[0]?.count ?? 0,
      page,
      pageSize,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/settings', async (_req: AuthRequest, res, next) => {
  try {
    const db = await getDb();
    const rows = await db.select().from(systemSettings);
    const map: Record<string, unknown> = {};
    for (const row of rows) {
      map[row.key] = row.value;
    }
    res.json({ settings: map });
  } catch (err) {
    next(err);
  }
});

router.patch('/settings', requireCsrf, async (req: AuthRequest, res, next) => {
  try {
    const input = settingsPatchSchema.parse(req.body);
    const db = await getDb();
    const now = new Date();

    if (input.allowPublicRegistration !== undefined || input.requireAdminApproval !== undefined) {
      const existing = await db
        .select()
        .from(systemSettings)
        .where(eq(systemSettings.key, 'registration_policy'))
        .limit(1);
      const prev = (existing[0]?.value || {}) as Record<string, unknown>;
      const nextPolicy = {
        ...prev,
        ...(input.allowPublicRegistration !== undefined
          ? { allowPublicRegistration: input.allowPublicRegistration }
          : {}),
        ...(input.requireAdminApproval !== undefined
          ? { requireAdminApproval: input.requireAdminApproval }
          : {}),
      };
      await db
        .insert(systemSettings)
        .values({
          key: 'registration_policy',
          value: nextPolicy,
          updatedBy: req.authUser!.id,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: systemSettings.key,
          set: {
            value: nextPolicy,
            updatedBy: req.authUser!.id,
            updatedAt: now,
          },
        });
    }

    if (input.bannerEnabled !== undefined || input.bannerMessage !== undefined) {
      const existing = await db
        .select()
        .from(systemSettings)
        .where(eq(systemSettings.key, 'platform_notice'))
        .limit(1);
      const prev = (existing[0]?.value || {}) as Record<string, unknown>;
      const nextVal = {
        ...prev,
        ...(input.bannerEnabled !== undefined ? { bannerEnabled: input.bannerEnabled } : {}),
        ...(input.bannerMessage !== undefined ? { bannerMessage: input.bannerMessage } : {}),
      };
      await db
        .insert(systemSettings)
        .values({
          key: 'platform_notice',
          value: nextVal,
          updatedBy: req.authUser!.id,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: systemSettings.key,
          set: {
            value: nextVal,
            updatedBy: req.authUser!.id,
            updatedAt: now,
          },
        });
    }

    if (input.sessionTtlHours !== undefined) {
      const existing = await db
        .select()
        .from(systemSettings)
        .where(eq(systemSettings.key, 'security_policy'))
        .limit(1);
      const prev = (existing[0]?.value || {}) as Record<string, unknown>;
      await db
        .insert(systemSettings)
        .values({
          key: 'security_policy',
          value: { ...prev, sessionTtlHours: input.sessionTtlHours },
          updatedBy: req.authUser!.id,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: systemSettings.key,
          set: {
            value: { ...prev, sessionTtlHours: input.sessionTtlHours },
            updatedBy: req.authUser!.id,
            updatedAt: now,
          },
        });
    }

    await recordAuditLog({
      actorUserId: req.authUser!.id,
      action: 'SETTINGS_UPDATED',
      entityType: 'system_settings',
      metadata: { keys: Object.keys(input) },
      ipAddress: getClientIp(req),
    });

    const rows = await db.select().from(systemSettings);
    const map: Record<string, unknown> = {};
    for (const row of rows) {
      map[row.key] = row.value;
    }
    res.json({ message: 'Platform settings updated.', settings: map });
  } catch (err) {
    next(err);
  }
});

export default router;
