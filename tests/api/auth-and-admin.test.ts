import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApiApp } from '../../backend/src/app.ts';
import { closeDb } from '../../backend/src/database/client.ts';
import { ensureBootstrapped } from '../../backend/src/database/bootstrap.ts';

process.env.NODE_ENV = 'test';

const app = createApiApp();

describe('Fortora Avex Trade — Auth, RBAC, and Admin Governance API', () => {
  beforeAll(async () => {
    await ensureBootstrapped();
  });

  afterAll(async () => {
    await closeDb();
  });

  it('auto-approves public registration by default and enforces manual approval, suspension, and session invalidation when toggled by admin', async () => {
    const autoUserAgent = request.agent(app);
    const userAgent = request.agent(app);
    const adminAgent = request.agent(app);

    // 1. Default policy: public registration auto-approves & activates immediately
    const autoRegRes = await autoUserAgent.post('/api/auth/register').send({
      firstName: 'Auto',
      lastName: 'Trader',
      username: 'auto_trader',
      email: 'auto.trader@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
    });

    expect(autoRegRes.status).toBe(201);
    expect(autoRegRes.body.autoApproved).toBe(true);
    expect(autoRegRes.body.user.registrationStatus).toBe('Approved');
    expect(autoRegRes.body.user.accountStatus).toBe('Active');
    expect(autoRegRes.body.user.userCode).toMatch(/^FAT-\d{6}$/);
    expect(autoRegRes.body.user.roles).toEqual(['user']);

    const autoProfile = await autoUserAgent.get('/api/user/profile');
    expect(autoProfile.status).toBe(200);
    expect(autoProfile.body.profile.username).toBe('auto_trader');

    const autoAdminBlocked = await autoUserAgent.get('/api/admin/overview');
    expect(autoAdminBlocked.status).toBe(403);

    // 2. Duplicate email or username is rejected
    const dupRes = await request(app).post('/api/auth/register').send({
      firstName: 'Dup',
      lastName: 'User',
      username: 'auto_trader',
      email: 'auto.trader@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
    });
    expect(dupRes.status).toBe(409);

    // 3. Reject privilege escalation fields during registration
    const escalationRes = await request(app).post('/api/auth/register').send({
      firstName: 'Hacker',
      lastName: 'User',
      username: 'hacker1',
      email: 'hacker@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
      role: 'admin',
    });
    expect(escalationRes.status).toBe(400);

    // 4. First-run admin bootstrap creates initial administrator and locks permanently
    const bootRes = await adminAgent.post('/api/admin/bootstrap').send({
      firstName: 'System',
      lastName: 'Admin',
      username: 'sysadmin',
      email: 'admin@example.com',
      password: 'AdminPass123',
      confirmPassword: 'AdminPass123',
    });
    expect(bootRes.status).toBe(201);
    const adminCsrf = bootRes.body.csrfToken;

    const secondBoot = await request(app).post('/api/admin/bootstrap').send({
      firstName: 'Second',
      lastName: 'Admin',
      username: 'sysadmin2',
      email: 'admin2@example.com',
      password: 'AdminPass123',
      confirmPassword: 'AdminPass123',
    });
    expect(secondBoot.status).toBe(403);

    // 5. Admin toggles manual approval mode on
    const policyPatch = await adminAgent
      .patch('/api/admin/settings')
      .set('X-CSRF-Token', adminCsrf)
      .send({ requireAdminApproval: true });
    expect(policyPatch.status).toBe(200);
    expect(policyPatch.body.settings.registration_policy.requireAdminApproval).toBe(true);

    // 6. Register pending user under manual approval policy
    const regRes = await userAgent.post('/api/auth/register').send({
      firstName: 'Elena',
      lastName: 'Vance',
      username: 'elena_test',
      email: 'elena.test@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
    });

    expect(regRes.status).toBe(201);
    expect(regRes.body.autoApproved).toBe(false);
    expect(regRes.body.user.registrationStatus).toBe('Pending');
    expect(regRes.body.user.accountStatus).toBe('Inactive');
    const userId = regRes.body.user.id;

    // 7. Pending user cannot access protected user endpoints or admin endpoints
    const pendingProfile = await userAgent.get('/api/user/profile');
    expect(pendingProfile.status).toBe(403);
    expect(pendingProfile.body.error.code).toBe('ACCOUNT_PENDING');

    const pendingAdmin = await userAgent.get('/api/admin/overview');
    expect(pendingAdmin.status).toBe(403);

    // 8. Admin overview reflects accurate counts
    const overviewRes = await adminAgent.get('/api/admin/overview');
    expect(overviewRes.status).toBe(200);
    expect(overviewRes.body.stats.pendingUsers).toBe(1);
    expect(overviewRes.body.stats.totalUsers).toBe(3);

    // 9. Admin approves Elena
    const approveRes = await adminAgent
      .post(`/api/admin/registrations/${userId}/approve`)
      .set('X-CSRF-Token', adminCsrf)
      .send({ notes: 'Verified identity' });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.user.registrationStatus).toBe('Approved');
    expect(approveRes.body.user.accountStatus).toBe('Active');

    // 10. Approved user can now access /api/user/profile and update profile
    const loginRes = await userAgent.post('/api/auth/login').send({
      identifier: 'elena_test',
      password: 'Password123',
      portal: 'user',
    });
    expect(loginRes.status).toBe(200);
    const userCsrf = loginRes.body.csrfToken;

    const profileRes = await userAgent.get('/api/user/profile');
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.profile.username).toBe('elena_test');

    const patchRes = await userAgent
      .patch('/api/user/profile')
      .set('X-CSRF-Token', userCsrf)
      .send({ country: 'United Kingdom' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.profile.country).toBe('United Kingdom');

    // 11. Admin suspends Elena -> session revoked and access blocked
    const suspendRes = await adminAgent
      .post(`/api/admin/users/${userId}/suspend`)
      .set('X-CSRF-Token', adminCsrf);
    expect(suspendRes.status).toBe(200);

    const blockedAfterSuspend = await userAgent.get('/api/user/profile');
    expect(blockedAfterSuspend.status).toBe(401);

    const loginSuspended = await userAgent.post('/api/auth/login').send({
      identifier: 'elena.test@example.com',
      password: 'Password123',
    });
    expect(loginSuspended.status).toBe(403);
    expect(loginSuspended.body.error.code).toBe('ACCOUNT_SUSPENDED');

    // 12. Admin reactivates Elena -> user logs in and changes password -> sessions invalidated
    const reactivateRes = await adminAgent
      .post(`/api/admin/users/${userId}/activate`)
      .set('X-CSRF-Token', adminCsrf);
    expect(reactivateRes.status).toBe(200);

    const login2 = await userAgent.post('/api/auth/login').send({
      identifier: 'elena.test@example.com',
      password: 'Password123',
    });
    expect(login2.status).toBe(200);

    const pwRes = await userAgent
      .post('/api/auth/change-password')
      .set('X-CSRF-Token', login2.body.csrfToken)
      .send({
        currentPassword: 'Password123',
        newPassword: 'NewPassword456',
        confirmNewPassword: 'NewPassword456',
      });
    expect(pwRes.status).toBe(200);

    const afterPwChange = await userAgent.get('/api/user/profile');
    expect(afterPwChange.status).toBe(401);

    // 13. Register second user & reject with reason
    const secondReg = await request(app).post('/api/auth/register').send({
      firstName: 'Marcus',
      lastName: 'Declined',
      username: 'marcus_dec',
      email: 'marcus@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
    });
    expect(secondReg.status).toBe(201);

    const rejectRes = await adminAgent
      .post(`/api/admin/registrations/${secondReg.body.user.id}/reject`)
      .set('X-CSRF-Token', adminCsrf)
      .send({ rejectionReason: 'Unable to verify applicant details.' });
    expect(rejectRes.status).toBe(200);

    const rejectedLogin = await request(app).post('/api/auth/login').send({
      identifier: 'marcus_dec',
      password: 'Password123',
    });
    expect(rejectedLogin.status).toBe(403);
    expect(rejectedLogin.body.error.code).toBe('ACCOUNT_REJECTED');
    expect(rejectedLogin.body.error.details.rejectionReason).toBe('Unable to verify applicant details.');

    // 14. Audit logs verify administrative history without leaking secrets
    const logsRes = await adminAgent.get('/api/admin/audit-logs');
    expect(logsRes.status).toBe(200);
    expect(logsRes.body.items.length).toBeGreaterThanOrEqual(7);
    const serialized = JSON.stringify(logsRes.body.items);
    expect(serialized).not.toContain('Password123');
    expect(serialized).not.toContain('AdminPass123');
  });
});
