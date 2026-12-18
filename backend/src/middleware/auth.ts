import type { NextFunction, Request, Response } from 'express';
import { and, eq, gt, isNull } from 'drizzle-orm';
import { getDb } from '../database/client.ts';
import { roles, sessions, userRoles, users } from '../database/schema.ts';
import { hashSessionToken } from '../utils/crypto.ts';
import { clearSessionCookie, SESSION_COOKIE_NAME } from '../utils/cookies.ts';

export interface AuthenticatedUser {
  id: string;
  userCode: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  registrationStatus: 'Pending' | 'Approved' | 'Rejected';
  accountStatus: 'Inactive' | 'Active' | 'Deactivated' | 'Suspended';
  kycStatus: 'Not Submitted' | 'Pending Review' | 'Verified' | 'Requires Action';
  country: string;
  phone: string;
  timezone: string;
  referralCode: string;
  roles: string[];
  lastLoginAt: Date | null;
  createdAt: Date;
}

export interface AuthSessionContext {
  sessionId: string;
  csrfToken: string;
  expiresAt: Date;
}

export interface AuthRequest extends Request {
  authUser?: AuthenticatedUser;
  authSession?: AuthSessionContext;
}

export async function attachAuth(req: AuthRequest, _res: Response, next: NextFunction): Promise<void> {
  try {
    const rawToken = req.cookies?.[SESSION_COOKIE_NAME];
    if (!rawToken || typeof rawToken !== 'string') {
      return next();
    }

    const tokenHash = hashSessionToken(rawToken);
    const db = await getDb();
    const now = new Date();

    const sessionRows = await db
      .select()
      .from(sessions)
      .where(and(eq(sessions.tokenHash, tokenHash), isNull(sessions.revokedAt), gt(sessions.expiresAt, now)))
      .limit(1);

    if (sessionRows.length === 0) {
      return next();
    }

    const session = sessionRows[0];
    const userRows = await db.select().from(users).where(eq(users.id, session.userId)).limit(1);
    if (userRows.length === 0) {
      return next();
    }

    const u = userRows[0];
    const roleRows = await db
      .select({ name: roles.name })
      .from(userRoles)
      .innerJoin(roles, eq(userRoles.roleId, roles.id))
      .where(eq(userRoles.userId, u.id));

    req.authUser = {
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
      lastLoginAt: u.lastLoginAt,
      createdAt: u.createdAt,
    };

    req.authSession = {
      sessionId: session.id,
      csrfToken: session.csrfToken,
      expiresAt: session.expiresAt,
    };

    // Update lastSeenAt asynchronously without blocking request
    db.update(sessions)
      .set({ lastSeenAt: now })
      .where(eq(sessions.id, session.id))
      .catch(() => {});

    return next();
  } catch (err) {
    return next(err);
  }
}

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction): void {
  if (!req.authUser || !req.authSession) {
    res.status(401).json({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Authentication required. Please sign in.',
      },
    });
    return;
  }
  next();
}

export function requireCsrf(req: AuthRequest, res: Response, next: NextFunction): void {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return next();
  }

  // If authenticated via cookie session, require matching CSRF token header
  if (req.authSession) {
    const headerToken = req.headers['x-csrf-token'];
    if (typeof headerToken !== 'string' || headerToken !== req.authSession.csrfToken) {
      res.status(403).json({
        error: {
          code: 'CSRF_INVALID',
          message: 'Invalid or missing CSRF verification token.',
        },
      });
      return;
    }
  }
  next();
}

export function requireWorkspaceAccess(req: AuthRequest, res: Response, next: NextFunction): void {
  if (!req.authUser) {
    res.status(401).json({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Authentication required.',
      },
    });
    return;
  }

  const { registrationStatus, accountStatus } = req.authUser;

  if (registrationStatus === 'Pending') {
    res.status(403).json({
      error: {
        code: 'ACCOUNT_PENDING',
        message: 'Your registration is awaiting administrator approval.',
      },
    });
    return;
  }

  if (registrationStatus === 'Rejected') {
    res.status(403).json({
      error: {
        code: 'ACCOUNT_REJECTED',
        message: 'Your registration request was declined.',
      },
    });
    return;
  }

  if (accountStatus === 'Deactivated') {
    clearSessionCookie(req, res);
    res.status(403).json({
      error: {
        code: 'ACCOUNT_DEACTIVATED',
        message: 'This account has been deactivated. Contact support or an administrator.',
      },
    });
    return;
  }

  if (accountStatus === 'Suspended') {
    clearSessionCookie(req, res);
    res.status(403).json({
      error: {
        code: 'ACCOUNT_SUSPENDED',
        message: 'This account is currently suspended.',
      },
    });
    return;
  }

  if (accountStatus !== 'Active') {
    res.status(403).json({
      error: {
        code: 'ACCOUNT_INACTIVE',
        message: 'Your account is not active.',
      },
    });
    return;
  }

  next();
}

export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction): void {
  if (!req.authUser) {
    res.status(401).json({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Administrator authentication required.',
      },
    });
    return;
  }

  if (!req.authUser.roles.includes('admin')) {
    res.status(403).json({
      error: {
        code: 'FORBIDDEN',
        message: 'Administrator privileges are required for this operation.',
      },
    });
    return;
  }

  if (req.authUser.registrationStatus !== 'Approved' || req.authUser.accountStatus !== 'Active') {
    res.status(403).json({
      error: {
        code: 'ADMIN_INACTIVE',
        message: 'Administrator account must be approved and active.',
      },
    });
    return;
  }

  next();
}
