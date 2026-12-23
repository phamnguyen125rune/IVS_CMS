import { apiFetch } from '@/utils/api-client';
import type { PublicSecurityPolicy, SecuritySettings } from '@/types/security.type';

const ADMIN_BASE = '/api/v1/admin/security-settings';

export const securityService = {
  getSettings: () => apiFetch<SecuritySettings>(ADMIN_BASE, { method: 'GET' }),

  updateSettings: (payload: SecuritySettings) =>
    apiFetch<SecuritySettings>(ADMIN_BASE, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  getPublicPolicy: () =>
    apiFetch<PublicSecurityPolicy>('/api/v1/security/public-policy', { method: 'GET' }),
};
