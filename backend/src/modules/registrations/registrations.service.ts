import { and, desc, eq, ilike, isNull, or, sql } from 'drizzle-orm';
import { getDb } from '../../database/client.ts';
import { registrationRequests, sessions, users } from '../../database/schema.ts';
import { recordAuditLog } from '../../utils/audit.ts';
import { AppError } from '../../middleware/errorHandler.ts';

export async function listRegistrations(params: {
  status?: string;
  q?: string;
  page: number;
  pageSize: number;
}) {
  const db = await getDb();
  const conditions = [];

  if (params.status && ['Pending', 'Approved', 'Rejected'].includes(params.status)) {
    conditions.push(eq(registrationRequests.status, params.status as 'Pending' | 'Approved' | 'Rejected'));
  }

  if (params.q && params.q.trim()) {
    const term = `%${params.q.trim()}%`;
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

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const offset = (params.page - 1) * params.pageSize;

  const totalRows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(registrationRequests)
    .innerJoin(users, eq(registrationRequests.userId, users.id))
    .where(whereClause);

  const items = await db
    .select({
      id: registrationRequests.id,
      userId: users.id,
      userCode: users.userCode,
      firstName: users.firstName,
      lastName: users.lastName,
      username: users.username,
      email: users.email,
      country: users.country,
      status: registrationRequests.status,
      accountStatus: users.accountStatus,
      rejectionReason: registrationRequests.rejectionReason,
      notes: registrationRequests.notes,
      reviewedBy: registrationRequests.reviewedBy,
      reviewedAt: registrationRequests.reviewedAt,
      submittedIp: registrationRequests.submittedIp,
      createdAt: registrationRequests.createdAt,
      updatedAt: registrationRequests.updatedAt,
    })
    .from(registrationRequests)
    .innerJoin(users, eq(registrationRequests.userId, users.id))
    .where(whereClause)
    .orderBy(desc(registrationRequests.createdAt))
    .limit(params.pageSize)
    .offset(offset);

  return {
    items,
    total: totalRows[0]?.count ?? 0,
    page: params.page,
    pageSize: params.pageSize,
  };
}

export async function approveRegistration(params: {
  idOrUserId: string;
  adminUserId: string;
  notes?: string;
  ipAddress: string;
}) {
  const db = await getDb();
  const reqRows = await db
    .select()
    .from(registrationRequests)
    .where(
      or(
        eq(registrationRequests.id, params.idOrUserId),
        eq(registrationRequests.userId, params.idOrUserId),
      ),
    )
    .limit(1);

  if (reqRows.length === 0) {
    throw new AppError(404, 'REGISTRATION_NOT_FOUND', 'Registration request not found.');
  }

  const reqRecord = reqRows[0];
  const now = new Date();

  await db
    .update(registrationRequests)
    .set({
      status: 'Approved',
      reviewedBy: params.adminUserId,
      reviewedAt: now,
      rejectionReason: null,
      notes: params.notes ?? reqRecord.notes,
      updatedAt: now,
    })
    .where(eq(registrationRequests.id, reqRecord.id));

  const updatedUsers = await db
    .update(users)
    .set({
      registrationStatus: 'Approved',
      accountStatus: 'Active',
      updatedAt: now,
    })
    .where(eq(users.id, reqRecord.userId))
    .returning();

  const updatedUser = updatedUsers[0];

  await recordAuditLog({
    actorUserId: params.adminUserId,
    targetUserId: reqRecord.userId,
    action: 'REGISTRATION_APPROVED',
    entityType: 'registration_request',
    entityId: reqRecord.id,
    metadata: {
      userCode: updatedUser.userCode,
      username: updatedUser.username,
      notes: params.notes || null,
    },
    ipAddress: params.ipAddress,
  });

  return updatedUser;
}

export async function rejectRegistration(params: {
  idOrUserId: string;
  adminUserId: string;
  rejectionReason: string;
  ipAddress: string;
}) {
  const db = await getDb();
  const reqRows = await db
    .select()
    .from(registrationRequests)
    .where(
      or(
        eq(registrationRequests.id, params.idOrUserId),
        eq(registrationRequests.userId, params.idOrUserId),
      ),
    )
    .limit(1);

  if (reqRows.length === 0) {
    throw new AppError(404, 'REGISTRATION_NOT_FOUND', 'Registration request not found.');
  }

  const reqRecord = reqRows[0];
  const now = new Date();

  await db
    .update(registrationRequests)
    .set({
      status: 'Rejected',
      reviewedBy: params.adminUserId,
      reviewedAt: now,
      rejectionReason: params.rejectionReason,
      updatedAt: now,
    })
    .where(eq(registrationRequests.id, reqRecord.id));

  const updatedUsers = await db
    .update(users)
    .set({
      registrationStatus: 'Rejected',
      accountStatus: 'Inactive',
      updatedAt: now,
    })
    .where(eq(users.id, reqRecord.userId))
    .returning();

  // Revoke any active sessions if user had a pending session
  await db
    .update(sessions)
    .set({ revokedAt: now })
    .where(and(eq(sessions.userId, reqRecord.userId), isNull(sessions.revokedAt)));

  const updatedUser = updatedUsers[0];

  await recordAuditLog({
    actorUserId: params.adminUserId,
    targetUserId: reqRecord.userId,
    action: 'REGISTRATION_REJECTED',
    entityType: 'registration_request',
    entityId: reqRecord.id,
    metadata: {
      userCode: updatedUser.userCode,
      username: updatedUser.username,
      rejectionReason: params.rejectionReason,
    },
    ipAddress: params.ipAddress,
  });

  return updatedUser;
}
