export type RegistrationStatus = 'Pending' | 'Approved' | 'Rejected';
export type AccountStatus = 'Inactive' | 'Active' | 'Deactivated' | 'Suspended';
export type KycStatus = 'Not Submitted' | 'Pending Review' | 'Verified' | 'Requires Action';

export interface AuthUser {
  id: string;
  userCode: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  registrationStatus: RegistrationStatus;
  accountStatus: AccountStatus;
  kycStatus: KycStatus;
  country: string;
  phone: string;
  timezone: string;
  referralCode: string;
  roles: string[];
  rejectionReason?: string | null;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface UserSessionItem {
  id: string;
  ipAddress: string | null;
  userAgent: string | null;
  expiresAt: string;
  lastSeenAt: string;
  createdAt: string;
  isCurrent: boolean;
}

export interface KycSubmission {
  id: string;
  userId: string;
  documentType: string;
  documentNumberLast4: string;
  issuingCountry: string;
  dateOfBirth: string;
  residentialAddress: string;
  status: KycStatus;
  submittedAt: string;
  updatedAt: string;
}

export interface ReferralEntry {
  id: string;
  userCode: string;
  username: string;
  registrationStatus: RegistrationStatus;
  accountStatus: AccountStatus;
  createdAt: string;
}

export interface AdminOverviewStats {
  totalUsers: number;
  pendingUsers: number;
  approvedUsers: number;
  rejectedUsers: number;
  activeUsers: number;
  suspendedUsers: number;
  deactivatedUsers: number;
}

export interface RegistrationRequestItem {
  id: string;
  userId: string;
  userCode: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  country: string | null;
  status: RegistrationStatus;
  accountStatus: AccountStatus;
  rejectionReason: string | null;
  notes: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  submittedIp: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUserRow {
  id: string;
  userCode: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  registrationStatus: RegistrationStatus;
  accountStatus: AccountStatus;
  kycStatus: KycStatus;
  country: string | null;
  roles: string[];
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogItem {
  id: string;
  actorUserId: string | null;
  targetUserId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: Record<string, unknown>;
  ipAddress: string | null;
  createdAt: string;
  actor?: { id: string; userCode: string; username: string } | null;
  target?: { id: string; userCode: string; username: string } | null;
}

export interface SystemSettingsMap {
  registration_policy?: {
    allowPublicRegistration: boolean;
    requireAdminApproval: boolean;
    defaultAccountStatusOnApproval: string;
  };
  security_policy?: {
    sessionTtlHours: number;
    maxActiveSessionsPerUser: number;
    requireStrongPassword: boolean;
  };
  platform_notice?: {
    bannerEnabled: boolean;
    bannerMessage: string;
  };
}
