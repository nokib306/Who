import { Router } from 'express';
import { and, desc, eq, isNull } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '../../database/client.ts';
import { kycSubmissions, sessions, users } from '../../database/schema.ts';
import {
  type AuthRequest,
  requireAuth,
  requireCsrf,
  requireWorkspaceAccess,
} from '../../middleware/auth.ts';
import { recordAuditLog } from '../../utils/audit.ts';
import { getClientIp } from '../../utils/cookies.ts';
import { AppError } from '../../middleware/errorHandler.ts';

const router = Router();

router.use(requireAuth, requireWorkspaceAccess);

const updateProfileSchema = z
  .object({
    firstName: z.string().trim().min(1, 'First name is required.').max(80).optional(),
    lastName: z.string().trim().min(1, 'Last name is required.').max(80).optional(),
    country: z.string().trim().max(80).optional(),
    phone: z.string().trim().max(40).optional(),
    timezone: z.string().trim().min(1).max(64).optional(),
  })
  .strict();

const kycSubmitSchema = z.object({
  documentType: z.enum(['Passport', 'National ID', 'Drivers License']),
  documentNumberLast4: z
    .string()
    .trim()
    .min(4, 'Enter the last 4 characters of your document ID.')
    .max(8),
  issuingCountry: z.string().trim().min(2, 'Issuing country is required.').max(80),
  dateOfBirth: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format.'),
  residentialAddress: z.string().trim().min(8, 'Enter your full residential address.').max(300),
});

router.get('/profile', async (req: AuthRequest, res, next) => {
  try {
    const db = await getDb();
    const userId = req.authUser!.id;
    const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (rows.length === 0) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User profile not found.');
    }
    const u = rows[0];
    res.json({
      profile: {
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
        roles: req.authUser!.roles,
        lastLoginAt: u.lastLoginAt,
        createdAt: u.createdAt,
        updatedAt: u.updatedAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/profile', requireCsrf, async (req: AuthRequest, res, next) => {
  try {
    const db = await getDb();
    const input = updateProfileSchema.parse(req.body);
    const userId = req.authUser!.id;

    const updated = await db
      .update(users)
      .set({
        ...(input.firstName !== undefined ? { firstName: input.firstName } : {}),
        ...(input.lastName !== undefined ? { lastName: input.lastName } : {}),
        ...(input.country !== undefined ? { country: input.country } : {}),
        ...(input.phone !== undefined ? { phone: input.phone } : {}),
        ...(input.timezone !== undefined ? { timezone: input.timezone } : {}),
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();

    const u = updated[0];

    await recordAuditLog({
      actorUserId: userId,
      targetUserId: userId,
      action: 'PROFILE_UPDATED',
      entityType: 'user',
      entityId: userId,
      metadata: { fields: Object.keys(input) },
      ipAddress: getClientIp(req),
    });

    res.json({
      message: 'Profile updated successfully.',
      profile: {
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
        roles: req.authUser!.roles,
        lastLoginAt: u.lastLoginAt,
        createdAt: u.createdAt,
        updatedAt: u.updatedAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/sessions', async (req: AuthRequest, res, next) => {
  try {
    const db = await getDb();
    const rows = await db
      .select({
        id: sessions.id,
        ipAddress: sessions.ipAddress,
        userAgent: sessions.userAgent,
        expiresAt: sessions.expiresAt,
        lastSeenAt: sessions.lastSeenAt,
        createdAt: sessions.createdAt,
      })
      .from(sessions)
      .where(and(eq(sessions.userId, req.authUser!.id), isNull(sessions.revokedAt)))
      .orderBy(desc(sessions.lastSeenAt));

    res.json({
      sessions: rows.map((s) => ({
        ...s,
        isCurrent: s.id === req.authSession!.sessionId,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/sessions/:id', requireCsrf, async (req: AuthRequest, res, next) => {
  try {
    const db = await getDb();
    const targetSessionId = String(req.params.id);
    if (targetSessionId === req.authSession!.sessionId) {
      throw new AppError(400, 'CANNOT_REVOKE_CURRENT', 'Use Sign Out to end your current session.');
    }

    const updated = await db
      .update(sessions)
      .set({ revokedAt: new Date() })
      .where(and(eq(sessions.id, targetSessionId), eq(sessions.userId, req.authUser!.id)))
      .returning({ id: sessions.id });

    if (updated.length === 0) {
      throw new AppError(404, 'SESSION_NOT_FOUND', 'Active session not found.');
    }

    res.json({ message: 'Session terminated.' });
  } catch (err) {
    next(err);
  }
});

router.get('/kyc', async (req: AuthRequest, res, next) => {
  try {
    const db = await getDb();
    const rows = await db
      .select()
      .from(kycSubmissions)
      .where(eq(kycSubmissions.userId, req.authUser!.id))
      .limit(1);

    res.json({
      kycStatus: req.authUser!.kycStatus,
      submission: rows[0] || null,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/kyc', requireCsrf, async (req: AuthRequest, res, next) => {
  try {
    const db = await getDb();
    const input = kycSubmitSchema.parse(req.body);
    const userId = req.authUser!.id;
    const now = new Date();

    const upserted = await db
      .insert(kycSubmissions)
      .values({
        userId,
        documentType: input.documentType,
        documentNumberLast4: input.documentNumberLast4,
        issuingCountry: input.issuingCountry,
        dateOfBirth: input.dateOfBirth,
        residentialAddress: input.residentialAddress,
        status: 'Pending Review',
        submittedAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: kycSubmissions.userId,
        set: {
          documentType: input.documentType,
          documentNumberLast4: input.documentNumberLast4,
          issuingCountry: input.issuingCountry,
          dateOfBirth: input.dateOfBirth,
          residentialAddress: input.residentialAddress,
          status: 'Pending Review',
          updatedAt: now,
        },
      })
      .returning();

    await db
      .update(users)
      .set({ kycStatus: 'Pending Review', updatedAt: now })
      .where(eq(users.id, userId));

    await recordAuditLog({
      actorUserId: userId,
      targetUserId: userId,
      action: 'KYC_SUBMITTED',
      entityType: 'kyc_submission',
      entityId: upserted[0].id,
      metadata: { documentType: input.documentType, issuingCountry: input.issuingCountry },
      ipAddress: getClientIp(req),
    });

    res.status(201).json({
      message: 'Identity verification submitted for compliance review.',
      kycStatus: 'Pending Review',
      submission: upserted[0],
    });
  } catch (err) {
    next(err);
  }
});

router.get('/referrals', async (req: AuthRequest, res, next) => {
  try {
    const db = await getDb();
    const referredUsers = await db
      .select({
        id: users.id,
        userCode: users.userCode,
        username: users.username,
        registrationStatus: users.registrationStatus,
        accountStatus: users.accountStatus,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.referredByUserId, req.authUser!.id))
      .orderBy(desc(users.createdAt));

    res.json({
      referralCode: req.authUser!.referralCode,
      referredCount: referredUsers.length,
      approvedCount: referredUsers.filter((r) => r.registrationStatus === 'Approved').length,
      referrals: referredUsers,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
