import { apiFetch } from '@/utils/api-client';
import type {
  ActiveSession,
  MfaMode,
  MfaRecoveryCodesResponse,
  MfaSetupResponse,
  MfaStatus,
  PublicSecurityPolicy,
  RoleSecurityPolicy,
  SecuritySettings,
} from '@/types/security.type';

const ADMIN_BASE = '/api/v1/admin/security-settings';

export const securityService = {
  getSettings: () => apiFetch<SecuritySettings>(ADMIN_BASE, { method: 'GET' }),

  updateSettings: (payload: SecuritySettings) =>
    apiFetch<SecuritySettings>(ADMIN_BASE, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  getRolePolicies: () => apiFetch<RoleSecurityPolicy[]>(`${ADMIN_BASE}/roles`, { method: 'GET' }),

  updateRolePolicy: (roleId: number, payload: { mfaMode: MfaMode; maxSessions: number }) =>
    apiFetch<RoleSecurityPolicy>(`${ADMIN_BASE}/roles/${roleId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  revokeAllSessions: () =>
    apiFetch<{ revokedCount: number }>(`${ADMIN_BASE}/revoke-all-sessions`, { method: 'POST' }),

  getPublicPolicy: () =>
    apiFetch<PublicSecurityPolicy>('/api/v1/security/public-policy', { method: 'GET' }),

  getMfaStatus: () => apiFetch<MfaStatus>('/api/v1/auth/mfa/status', { method: 'GET' }),

  setupMfa: () => apiFetch<MfaSetupResponse>('/api/v1/auth/mfa/setup', { method: 'POST' }),

  verifySetupMfa: (code: string) =>
    apiFetch<MfaRecoveryCodesResponse>('/api/v1/auth/mfa/verify-setup', {
      method: 'POST',
      body: JSON.stringify({ code }),
    }),

  disableMfa: (code: string) =>
    apiFetch<void>('/api/v1/auth/mfa/disable', {
      method: 'POST',
      body: JSON.stringify({ code }),
    }),

  regenerateRecoveryCodes: (code: string) =>
    apiFetch<MfaRecoveryCodesResponse>('/api/v1/auth/mfa/recovery-codes/regenerate', {
      method: 'POST',
      body: JSON.stringify({ code }),
    }),

  getSessions: () => apiFetch<ActiveSession[]>('/api/v1/auth/sessions', { method: 'GET' }),

  revokeSession: (sessionId: number) =>
    apiFetch<void>(`/api/v1/auth/sessions/${sessionId}`, { method: 'DELETE' }),

  revokeOtherSessions: () =>
    apiFetch<{ revokedCount: number }>('/api/v1/auth/sessions/revoke-others', { method: 'POST' }),
};
