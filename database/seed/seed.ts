import { eq } from 'drizzle-orm';
import { getDb, closeDb } from '../../backend/src/database/client.ts';
import { bootstrapAdminFromEnv, ensureRolesAndSettings } from '../../backend/src/database/bootstrap.ts';
import { registrationRequests, userRoles, users } from '../../backend/src/database/schema.ts';
import { generateReferralCode, generateUserCode, hashPassword } from '../../backend/src/utils/crypto.ts';
import { recordAuditLog } from '../../backend/src/utils/audit.ts';

async function seed() {
  console.log('Seeding Fortora Avex Trade PostgreSQL database...');
  const db = await getDb();
  const { userRoleId } = await ensureRolesAndSettings();
  await bootstrapAdminFromEnv();

  const demoPassword = (process.env.SEED_DEMO_PASSWORD || '').trim();
  if (!demoPassword) {
    console.log(
      'SEED_DEMO_PASSWORD is not set — skipping demo user records. Core roles, settings, and env-configured admin were initialized.',
    );
    await closeDb();
    return;
  }

  const passwordHash = await hashPassword(demoPassword);

  const sampleUsers = [
    {
      firstName: 'Elena',
      lastName: 'Vance',
      username: 'elenavance',
      email: 'elena.vance@example.com',
      registrationStatus: 'Approved' as const,
      accountStatus: 'Active' as const,
      kycStatus: 'Verified' as const,
      country: 'United Kingdom',
      rejectionReason: null,
    },
    {
      firstName: 'Marcus',
      lastName: 'Thorne',
      username: 'mthorne',
      email: 'marcus.thorne@example.com',
      registrationStatus: 'Pending' as const,
      accountStatus: 'Inactive' as const,
      kycStatus: 'Not Submitted' as const,
      country: 'Canada',
      rejectionReason: null,
    },
    {
      firstName: 'Sora',
      lastName: 'Takahashi',
      username: 'sorat',
      email: 'sora.takahashi@example.com',
      registrationStatus: 'Rejected' as const,
      accountStatus: 'Inactive' as const,
      kycStatus: 'Not Submitted' as const,
      country: 'Japan',
      rejectionReason: 'Incomplete jurisdiction verification details.',
    },
    {
      firstName: 'Julian',
      lastName: 'Mercer',
      username: 'jmercer',
      email: 'julian.mercer@example.com',
      registrationStatus: 'Approved' as const,
      accountStatus: 'Suspended' as const,
      kycStatus: 'Requires Action' as const,
      country: 'Germany',
      rejectionReason: null,
    },
  ];

  for (const sample of sampleUsers) {
    const existing = await db.select().from(users).where(eq(users.email, sample.email)).limit(1);
    if (existing.length > 0) continue;

    const inserted = await db
      .insert(users)
      .values({
        userCode: generateUserCode(),
        firstName: sample.firstName,
        lastName: sample.lastName,
        username: sample.username,
        email: sample.email,
        passwordHash,
        registrationStatus: sample.registrationStatus,
        accountStatus: sample.accountStatus,
        kycStatus: sample.kycStatus,
        country: sample.country,
        referralCode: generateReferralCode(sample.username),
      })
      .returning();

    const user = inserted[0];
    await db.insert(userRoles).values({ userId: user.id, roleId: userRoleId }).onConflictDoNothing();

    await db
      .insert(registrationRequests)
      .values({
        userId: user.id,
        status: sample.registrationStatus,
        rejectionReason: sample.rejectionReason,
        reviewedAt: sample.registrationStatus === 'Pending' ? null : new Date(),
      })
      .onConflictDoNothing();

    await recordAuditLog({
      actorUserId: null,
      targetUserId: user.id,
      action: 'SEED_USER_CREATED',
      entityType: 'user',
      entityId: user.id,
      metadata: {
        registrationStatus: sample.registrationStatus,
        accountStatus: sample.accountStatus,
      },
    });
  }

  console.log('Seed completed successfully.');
  await closeDb();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
