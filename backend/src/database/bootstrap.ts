import { eq, sql } from 'drizzle-orm';
import { getDb } from './client.ts';
import { roles, systemSettings, userRoles, users } from './schema.ts';
import { env } from '../config/env.ts';
import { generateReferralCode, generateUserCode, hashPassword } from '../utils/crypto.ts';
import { recordAuditLog } from '../utils/audit.ts';

export async function ensureRolesAndSettings(): Promise<{ userRoleId: string; adminRoleId: string }> {
  const db = await getDb();

  await db
    .insert(roles)
    .values([
      {
        name: 'user',
        description: 'Standard Fortora Avex Trade workspace member',
      },
      {
        name: 'admin',
        description: 'Platform administrator with registration approval and user governance privileges',
      },
    ])
    .onConflictDoNothing({ target: roles.name });

  const allRoles = await db.select().from(roles);
  const userRole = allRoles.find((r) => r.name === 'user');
  const adminRole = allRoles.find((r) => r.name === 'admin');
  if (!userRole || !adminRole) {
    throw new Error('Core roles failed to initialize.');
  }

  const defaultSettings: Array<{ key: string; value: Record<string, unknown> }> = [
    {
      key: 'registration_policy',
      value: {
        allowPublicRegistration: true,
        requireAdminApproval: false,
        defaultAccountStatusOnApproval: 'Active',
      },
    },
    {
      key: 'security_policy',
      value: {
        sessionTtlHours: env.sessionTtlHours,
        maxActiveSessionsPerUser: 5,
        requireStrongPassword: true,
      },
    },
    {
      key: 'platform_notice',
      value: {
        bannerEnabled: true,
        bannerMessage:
          'Trading modules operate in Demonstration Mode using simulated market pricing until live brokerage custody is connected.',
      },
    },
  ];

  for (const setting of defaultSettings) {
    await db
      .insert(systemSettings)
      .values(setting)
      .onConflictDoNothing({ target: systemSettings.key });
  }

  return { userRoleId: userRole.id, adminRoleId: adminRole.id };
}

export async function hasAnyAdmin(): Promise<boolean> {
  const db = await getDb();
  const rows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(userRoles)
    .innerJoin(roles, eq(userRoles.roleId, roles.id))
    .where(eq(roles.name, 'admin'));

  return (rows[0]?.count ?? 0) > 0;
}

export async function bootstrapAdminFromEnv(): Promise<void> {
  const { email, username, password, firstName, lastName } = env.adminBootstrap;
  if (!email || !password) return;

  const db = await getDb();
  const { userRoleId, adminRoleId } = await ensureRolesAndSettings();
  const effectiveUsername = username || email.split('@')[0].replace(/[^a-z0-9_]/g, '').slice(0, 32) || 'admin';
  const passwordHash = await hashPassword(password);

  const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
  let adminId: string;

  if (existing.length > 0) {
    adminId = existing[0].id;
    await db
      .update(users)
      .set({
        passwordHash,
        registrationStatus: 'Approved',
        accountStatus: 'Active',
        updatedAt: new Date(),
      })
      .where(eq(users.id, adminId));
  } else {
    const inserted = await db
      .insert(users)
      .values({
        userCode: generateUserCode(),
        firstName: firstName || 'System',
        lastName: lastName || 'Administrator',
        username: effectiveUsername,
        email,
        passwordHash,
        registrationStatus: 'Approved',
        accountStatus: 'Active',
        kycStatus: 'Verified',
        referralCode: generateReferralCode(effectiveUsername),
      })
      .returning({ id: users.id });
    adminId = inserted[0].id;

    await recordAuditLog({
      actorUserId: adminId,
      targetUserId: adminId,
      action: 'ADMIN_BOOTSTRAPPED',
      entityType: 'user',
      entityId: adminId,
      metadata: { source: 'environment' },
    });
  }

  await db
    .insert(userRoles)
    .values([
      { userId: adminId, roleId: userRoleId },
      { userId: adminId, roleId: adminRoleId },
    ])
    .onConflictDoNothing();
}

let bootPromise: Promise<void> | null = null;
export async function ensureBootstrapped(): Promise<void> {
  if (!bootPromise) {
    bootPromise = (async () => {
      await getDb();
      await ensureRolesAndSettings();
      await bootstrapAdminFromEnv();
    })();
  }
  await bootPromise;
}
