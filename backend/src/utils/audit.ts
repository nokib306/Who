import { getDb } from '../database/client.ts';
import { auditLogs } from '../database/schema.ts';

const SENSITIVE_KEYS = new Set([
  'password',
  'currentPassword',
  'newPassword',
  'confirmPassword',
  'passwordHash',
  'token',
  'tokenHash',
  'csrfToken',
  'sessionToken',
  'secret',
  'cookie',
]);

function sanitizeMetadata(input?: Record<string, unknown>): Record<string, unknown> {
  if (!input) return {};
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (SENSITIVE_KEYS.has(key)) continue;
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      clean[key] = sanitizeMetadata(value as Record<string, unknown>);
    } else {
      clean[key] = value;
    }
  }
  return clean;
}

export async function recordAuditLog(params: {
  actorUserId?: string | null;
  targetUserId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
}): Promise<void> {
  const db = await getDb();
  await db.insert(auditLogs).values({
    actorUserId: params.actorUserId ?? null,
    targetUserId: params.targetUserId ?? null,
    action: params.action,
    entityType: params.entityType,
    entityId: params.entityId ?? null,
    metadata: sanitizeMetadata(params.metadata),
    ipAddress: params.ipAddress ?? null,
  });
}
