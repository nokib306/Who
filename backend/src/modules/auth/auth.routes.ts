import crypto from 'node:crypto';
import { Router } from 'express';
import { and, eq, isNull, or } from 'drizzle-orm';
import { z } from 'zod';
import firebaseConfig from '../../../../firebase-applet-config.json';
import { getDb } from '../../database/client.ts';
import { ensureBootstrapped, ensureRolesAndSettings, hasAnyAdmin } from '../../database/bootstrap.ts';
import {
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
  verifyPassword,
} from '../../utils/crypto.ts';
import { clearSessionCookie, getClientIp, setSessionCookie } from '../../utils/cookies.ts';
import { recordAuditLog } from '../../utils/audit.ts';
import { type AuthRequest, requireAuth, requireCsrf } from '../../middleware/auth.ts';
import { authRateLimiter } from '../../middleware/rateLimit.ts';
import { AppError } from '../../middleware/errorHandler.ts';

const router = Router();

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long.')
  .max(128, 'Password must be at most 128 characters.')
  .regex(/[A-Z]/, 'Password must include at least one uppercase letter.')
  .regex(/[a-z]/, 'Password must include at least one lowercase letter.')
  .regex(/[0-9]/, 'Password must include at least one number.');

const registerSchema = z
  .object({
    firstName: z.string().trim().min(1, 'First name is required.').max(80),
    lastName: z.string().trim().min(1, 'Last name is required.').max(80),
    username: z
      .string()
      .trim()
      .toLowerCase()
      .min(3, 'Username must be at least 3 characters.')
      .max(32, 'Username must be at most 32 characters.')
      .regex(/^[a-z0-9_]+$/, 'Username may only contain letters, numbers, and underscores.'),
    email: z.string().trim().toLowerCase().email('Please provide a valid email address.').max(255),
    password: passwordSchema,
    confirmPassword: z.string(),
    referralCode: z.string().trim().max(24).optional(),
  })
  .strict()
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Email or username is required.').max(255),
  password: z.string().min(1, 'Password is required.').max(128),
  portal: z.enum(['user', 'admin']).optional().default('user'),
});

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required.'),
    newPassword: passwordSchema,
    confirmNewPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: 'New passwords do not match.',
    path: ['confirmNewPassword'],
  });

async function createUserSession(
  req: AuthRequest,
  userId: string,
): Promise<{ rawToken: string; csrfToken: string; expiresAt: Date }> {
  const db = await getDb();
  const rawToken = generateSessionToken();
  const tokenHash = hashSessionToken(rawToken);
  const csrfToken = generateCsrfToken();
  const expiresAt = new Date(Date.now() + env.sessionTtlHours * 60 * 60 * 1000);

  await db.insert(sessions).values({
    userId,
    tokenHash,
    csrfToken,
    ipAddress: getClientIp(req),
    userAgent: (req.headers['user-agent'] || '').slice(0, 500),
    expiresAt,
  });

  return { rawToken, csrfToken, expiresAt };
}

router.post('/register', authRateLimiter, async (req: AuthRequest, res, next) => {
  try {
    await ensureBootstrapped();
    const db = await getDb();

    const policyRows = await db
      .select()
      .from(systemSettings)
      .where(eq(systemSettings.key, 'registration_policy'))
      .limit(1);
    const policy = (policyRows[0]?.value || {}) as {
      allowPublicRegistration?: boolean;
      requireAdminApproval?: boolean;
    };
    if (policy.allowPublicRegistration === false) {
      throw new AppError(403, 'REGISTRATION_CLOSED', 'Public registrations are currently paused by an administrator.');
    }
    const autoApprove = policy.requireAdminApproval === false;

    const input = registerSchema.parse(req.body);

    const existing = await db
      .select({ id: users.id, email: users.email, username: users.username })
      .from(users)
      .where(or(eq(users.email, input.email), eq(users.username, input.username)))
      .limit(1);

    if (existing.length > 0) {
      if (existing[0].email === input.email) {
        throw new AppError(409, 'EMAIL_EXISTS', 'An account with this email address already exists.');
      }
      throw new AppError(409, 'USERNAME_EXISTS', 'This username is already taken.');
    }

    let referredByUserId: string | null = null;
    if (input.referralCode) {
      const refUser = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.referralCode, input.referralCode.toUpperCase()))
        .limit(1);
      if (refUser.length > 0) {
        referredByUserId = refUser[0].id;
      }
    }

    const { userRoleId } = await ensureRolesAndSettings();
    const passwordHash = await hashPassword(input.password);
    const userCode = generateUserCode();
    const referralCode = generateReferralCode(input.username);
    const now = new Date();

    const inserted = await db
      .insert(users)
      .values({
        userCode,
        firstName: input.firstName,
        lastName: input.lastName,
        username: input.username,
        email: input.email,
        passwordHash,
        registrationStatus: autoApprove ? 'Approved' : 'Pending',
        accountStatus: autoApprove ? 'Active' : 'Inactive',
        kycStatus: 'Not Submitted',
        referralCode,
        referredByUserId,
        lastLoginAt: autoApprove ? now : null,
      })
      .returning();

    const newUser = inserted[0];

    await db.insert(userRoles).values({
      userId: newUser.id,
      roleId: userRoleId,
    });

    await db.insert(registrationRequests).values({
      userId: newUser.id,
      status: autoApprove ? 'Approved' : 'Pending',
      reviewedAt: autoApprove ? now : null,
      notes: autoApprove ? 'Automatically approved by platform registration policy.' : null,
      submittedIp: getClientIp(req),
    });

    await recordAuditLog({
      actorUserId: newUser.id,
      targetUserId: newUser.id,
      action: autoApprove ? 'REGISTRATION_AUTO_APPROVED' : 'REGISTRATION_SUBMITTED',
      entityType: 'registration_request',
      entityId: newUser.id,
      metadata: {
        userCode: newUser.userCode,
        username: newUser.username,
        autoApproved: autoApprove,
      },
      ipAddress: getClientIp(req),
    });

    const { rawToken, csrfToken, expiresAt } = await createUserSession(req, newUser.id);
    setSessionCookie(req, res, rawToken, expiresAt);

    res.status(201).json({
      message: autoApprove
        ? 'Account created and automatically activated.'
        : 'Registration submitted. Your account is pending administrator approval.',
      autoApproved: autoApprove,
      csrfToken,
      user: {
        id: newUser.id,
        userCode: newUser.userCode,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        username: newUser.username,
        email: newUser.email,
        registrationStatus: newUser.registrationStatus,
        accountStatus: newUser.accountStatus,
        kycStatus: newUser.kycStatus,
        country: newUser.country || '',
        phone: newUser.phone || '',
        timezone: newUser.timezone || 'UTC',
        referralCode: newUser.referralCode,
        roles: ['user'],
        lastLoginAt: newUser.lastLoginAt,
        createdAt: newUser.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', authRateLimiter, async (req: AuthRequest, res, next) => {
  try {
    await ensureBootstrapped();
    const db = await getDb();
    const input = loginSchema.parse(req.body);
    const identifier = input.identifier.toLowerCase();

    const userRows = await db
      .select()
      .from(users)
      .where(or(eq(users.email, identifier), eq(users.username, identifier)))
      .limit(1);

    if (userRows.length === 0) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email/username or password.');
    }

    const user = userRows[0];
    const valid = await verifyPassword(user.passwordHash, input.password);
    if (!valid) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email/username or password.');
    }

    const roleRows = await db
      .select({ name: roles.name })
      .from(userRoles)
      .innerJoin(roles, eq(userRoles.roleId, roles.id))
      .where(eq(userRoles.userId, user.id));
    const userRoleNames = roleRows.map((r) => r.name);

    if (input.portal === 'admin' && !userRoleNames.includes('admin')) {
      throw new AppError(403, 'ADMIN_REQUIRED', 'Administrator privileges are required to sign in here.');
    }

    if (user.registrationStatus === 'Pending') {
      throw new AppError(403, 'ACCOUNT_PENDING', 'Your registration is currently pending administrator approval.', {
        registrationStatus: user.registrationStatus,
        accountStatus: user.accountStatus,
        userCode: user.userCode,
        firstName: user.firstName,
      });
    }

    if (user.registrationStatus === 'Rejected') {
      const reqRows = await db
        .select({ rejectionReason: registrationRequests.rejectionReason })
        .from(registrationRequests)
        .where(eq(registrationRequests.userId, user.id))
        .limit(1);

      throw new AppError(403, 'ACCOUNT_REJECTED', 'Your registration request was not approved.', {
        registrationStatus: user.registrationStatus,
        accountStatus: user.accountStatus,
        userCode: user.userCode,
        firstName: user.firstName,
        rejectionReason: reqRows[0]?.rejectionReason || 'No reason provided.',
      });
    }

    if (user.accountStatus === 'Deactivated') {
      throw new AppError(403, 'ACCOUNT_DEACTIVATED', 'This account has been deactivated by an administrator.');
    }

    if (user.accountStatus === 'Suspended') {
      throw new AppError(403, 'ACCOUNT_SUSPENDED', 'This account is currently suspended.');
    }

    if (user.accountStatus !== 'Active') {
      throw new AppError(403, 'ACCOUNT_INACTIVE', 'This account is not active.');
    }

    const now = new Date();
    await db.update(users).set({ lastLoginAt: now, updatedAt: now }).where(eq(users.id, user.id));

    const { rawToken, csrfToken, expiresAt } = await createUserSession(req, user.id);
    setSessionCookie(req, res, rawToken, expiresAt);

    res.json({
      csrfToken,
      user: {
        id: user.id,
        userCode: user.userCode,
        firstName: user.firstName,
        lastName: user.lastName,
        username: user.username,
        email: user.email,
        registrationStatus: user.registrationStatus,
        accountStatus: user.accountStatus,
        kycStatus: user.kycStatus,
        country: user.country || '',
        phone: user.phone || '',
        timezone: user.timezone || 'UTC',
        referralCode: user.referralCode,
        roles: userRoleNames,
        lastLoginAt: now,
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', requireAuth, requireCsrf, async (req: AuthRequest, res, next) => {
  try {
    const db = await getDb();
    await db
      .update(sessions)
      .set({ revokedAt: new Date() })
      .where(eq(sessions.id, req.authSession!.sessionId));

    clearSessionCookie(req, res);
    res.json({ message: 'Signed out successfully.' });
  } catch (err) {
    next(err);
  }
});

router.get('/me', async (req: AuthRequest, res, next) => {
  try {
    await ensureBootstrapped();
    const adminExists = await hasAnyAdmin();
    const adminBootstrapRequired = !adminExists && !env.adminBootstrap.password;

    if (!req.authUser || !req.authSession) {
      res.json({
        authenticated: false,
        user: null,
        csrfToken: null,
        adminBootstrapRequired,
      });
      return;
    }

    let rejectionReason: string | null = null;
    if (req.authUser.registrationStatus === 'Rejected') {
      const db = await getDb();
      const rows = await db
        .select({ rejectionReason: registrationRequests.rejectionReason })
        .from(registrationRequests)
        .where(eq(registrationRequests.userId, req.authUser.id))
        .limit(1);
      rejectionReason = rows[0]?.rejectionReason || null;
    }

    res.json({
      authenticated: true,
      user: {
        ...req.authUser,
        rejectionReason,
      },
      csrfToken: req.authSession.csrfToken,
      adminBootstrapRequired,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/change-password', requireAuth, requireCsrf, async (req: AuthRequest, res, next) => {
  try {
    const db = await getDb();
    const input = changePasswordSchema.parse(req.body);

    const rows = await db.select().from(users).where(eq(users.id, req.authUser!.id)).limit(1);
    if (rows.length === 0) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User account not found.');
    }

    const user = rows[0];
    const currentValid = await verifyPassword(user.passwordHash, input.currentPassword);
    if (!currentValid) {
      throw new AppError(400, 'INVALID_CURRENT_PASSWORD', 'Current password is incorrect.');
    }

    const samePassword = await verifyPassword(user.passwordHash, input.newPassword);
    if (samePassword) {
      throw new AppError(400, 'PASSWORD_UNCHANGED', 'New password must be different from your current password.');
    }

    const newHash = await hashPassword(input.newPassword);
    const now = new Date();

    await db
      .update(users)
      .set({ passwordHash: newHash, updatedAt: now })
      .where(eq(users.id, user.id));

    // Invalidate all active sessions on password change
    await db
      .update(sessions)
      .set({ revokedAt: now })
      .where(and(eq(sessions.userId, user.id), isNull(sessions.revokedAt)));

    await recordAuditLog({
      actorUserId: user.id,
      targetUserId: user.id,
      action: 'PASSWORD_CHANGED',
      entityType: 'user',
      entityId: user.id,
      metadata: { sessionsInvalidated: true },
      ipAddress: getClientIp(req),
    });

    clearSessionCookie(req, res);
    res.json({
      message: 'Password updated. All active sessions have been signed out for security.',
      reauthenticationRequired: true,
    });
  } catch (err) {
    next(err);
  }
});

const firebaseGoogleSchema = z.object({
  idToken: z.string().min(20),
  portal: z.enum(['user', 'admin']).optional().default('user'),
});

router.post('/firebase-google', authRateLimiter, async (req: AuthRequest, res, next) => {
  try {
    await ensureBootstrapped();
    const { idToken, portal } = firebaseGoogleSchema.parse(req.body);

    const verifyResp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      },
    );

    if (!verifyResp.ok) {
      throw new AppError(401, 'FIREBASE_TOKEN_INVALID', 'Unable to verify Google Sign-In token.');
    }

    const verifyData = (await verifyResp.json()) as {
      users?: Array<{
        localId: string;
        email?: string;
        emailVerified?: boolean;
        displayName?: string;
      }>;
    };

    const fbUser = verifyData.users?.[0];
    if (!fbUser || !fbUser.email || !fbUser.emailVerified) {
      throw new AppError(401, 'EMAIL_NOT_VERIFIED', 'A verified Google email address is required.');
    }

    const email = fbUser.email.toLowerCase();
    const db = await getDb();
    let existingRows = await db.select().from(users).where(eq(users.email, email)).limit(1);
    const now = new Date();

    if (existingRows.length === 0) {
      if (portal === 'admin') {
        throw new AppError(403, 'ADMIN_REQUIRED', 'No administrator account exists for this Google email.');
      }

      const policyRows = await db
        .select()
        .from(systemSettings)
        .where(eq(systemSettings.key, 'registration_policy'))
        .limit(1);
      const policy = (policyRows[0]?.value || {}) as {
        allowPublicRegistration?: boolean;
        requireAdminApproval?: boolean;
      };

      if (policy.allowPublicRegistration === false) {
        throw new AppError(403, 'REGISTRATION_CLOSED', 'Public registrations are currently paused.');
      }

      const autoApprove = policy.requireAdminApproval === false;
      const { userRoleId } = await ensureRolesAndSettings();
      const baseUsername =
        email
          .split('@')[0]
          .replace(/[^a-z0-9_]/g, '')
          .slice(0, 22) || 'user';
      const candidateUsername = `${baseUsername}_${crypto.randomBytes(2).toString('hex')}`;
      const nameParts = (fbUser.displayName || baseUsername).trim().split(/\s+/);
      const firstName = nameParts[0]?.slice(0, 80) || 'Fortora';
      const lastName = nameParts.slice(1).join(' ').slice(0, 80) || 'Member';
      const randomPassHash = await hashPassword(crypto.randomBytes(24).toString('hex'));

      const inserted = await db
        .insert(users)
        .values({
          userCode: generateUserCode(),
          firstName,
          lastName,
          username: candidateUsername,
          email,
          passwordHash: randomPassHash,
          registrationStatus: autoApprove ? 'Approved' : 'Pending',
          accountStatus: autoApprove ? 'Active' : 'Inactive',
          kycStatus: 'Not Submitted',
          referralCode: generateReferralCode(candidateUsername),
          lastLoginAt: autoApprove ? now : null,
        })
        .returning();

      const created = inserted[0];
      await db.insert(userRoles).values({ userId: created.id, roleId: userRoleId });
      await db.insert(registrationRequests).values({
        userId: created.id,
        status: autoApprove ? 'Approved' : 'Pending',
        reviewedAt: autoApprove ? now : null,
        notes: autoApprove ? 'Automatic registration via Google Sign-In.' : null,
        submittedIp: getClientIp(req),
      });

      await recordAuditLog({
        actorUserId: created.id,
        targetUserId: created.id,
        action: autoApprove ? 'REGISTRATION_AUTO_APPROVED' : 'REGISTRATION_SUBMITTED',
        entityType: 'registration_request',
        entityId: created.id,
        metadata: { provider: 'firebase_google', autoApproved: autoApprove },
        ipAddress: getClientIp(req),
      });

      existingRows = [created];
    }

    const user = existingRows[0];
    const roleRows = await db
      .select({ name: roles.name })
      .from(userRoles)
      .innerJoin(roles, eq(userRoles.roleId, roles.id))
      .where(eq(userRoles.userId, user.id));
    const userRoleNames = roleRows.map((r) => r.name);

    if (portal === 'admin' && !userRoleNames.includes('admin')) {
      throw new AppError(403, 'ADMIN_REQUIRED', 'Administrator privileges are required.');
    }

    if (user.registrationStatus === 'Pending') {
      const { rawToken, csrfToken, expiresAt } = await createUserSession(req, user.id);
      setSessionCookie(req, res, rawToken, expiresAt);
      throw new AppError(403, 'ACCOUNT_PENDING', 'Your registration is awaiting administrator approval.', {
        registrationStatus: user.registrationStatus,
        accountStatus: user.accountStatus,
        userCode: user.userCode,
        firstName: user.firstName,
        csrfToken,
      });
    }

    if (user.registrationStatus === 'Rejected') {
      throw new AppError(403, 'ACCOUNT_REJECTED', 'Your registration request was declined.', {
        registrationStatus: user.registrationStatus,
        userCode: user.userCode,
        firstName: user.firstName,
      });
    }

    if (user.accountStatus === 'Deactivated') {
      throw new AppError(403, 'ACCOUNT_DEACTIVATED', 'This account has been deactivated.');
    }
    if (user.accountStatus === 'Suspended') {
      throw new AppError(403, 'ACCOUNT_SUSPENDED', 'This account is currently suspended.');
    }
    if (user.accountStatus !== 'Active') {
      throw new AppError(403, 'ACCOUNT_INACTIVE', 'This account is not active.');
    }

    await db.update(users).set({ lastLoginAt: now, updatedAt: now }).where(eq(users.id, user.id));
    const { rawToken, csrfToken, expiresAt } = await createUserSession(req, user.id);
    setSessionCookie(req, res, rawToken, expiresAt);

    res.json({
      csrfToken,
      user: {
        id: user.id,
        userCode: user.userCode,
        firstName: user.firstName,
        lastName: user.lastName,
        username: user.username,
        email: user.email,
        registrationStatus: user.registrationStatus,
        accountStatus: user.accountStatus,
        kycStatus: user.kycStatus,
        country: user.country || '',
        phone: user.phone || '',
        timezone: user.timezone || 'UTC',
        referralCode: user.referralCode,
        roles: userRoleNames,
        lastLoginAt: now,
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
