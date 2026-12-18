import { apiFetch } from '@/utils/api-client';
import {
  Api,
  UpdatePermissionByIdPayload,
  UpdatePermissionByLinkPayload,
  PermissionLinkPayload,
} from '@/types';

const permissionApiLink = '/api/v1/permissions';
const PERMISSION_CACHE_TTL_MS = 30_000;

interface CachedPermissionEntry {
  expiresAt: number;
  promise: Promise<boolean>;
}

export interface IPermissionService {
  getAllApiActions(): Promise<Api[]>;

  updateRolePermissionsById(roleId: number, payload: UpdatePermissionByIdPayload): Promise<string>;

  updateRolePermissionsByApiLink(
    roleId: number,
    payload: UpdatePermissionByLinkPayload
  ): Promise<string>;

  checkPermission(payload: PermissionLinkPayload): Promise<boolean>;

  clearPermissionCache(): void;
}

export class PermissionService implements IPermissionService {
  private permissionCache = new Map<string, CachedPermissionEntry>();

  clearPermissionCache(): void {
    this.permissionCache.clear();
  }

  async getAllApiActions(): Promise<Api[]> {
    return apiFetch<Api[]>(`${permissionApiLink}/apiAction`, {
      method: 'GET',
    });
  }

  async updateRolePermissionsById(
    roleId: number,
    payload: UpdatePermissionByIdPayload
  ): Promise<string> {
    const result = await apiFetch<string>(`${permissionApiLink}/update/${roleId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    this.clearPermissionCache();
    return result;
  }

  async updateRolePermissionsByApiLink(
    roleId: number,
    payload: UpdatePermissionByLinkPayload
  ): Promise<string> {
    const result = await apiFetch<string>(`${permissionApiLink}/update/link/${roleId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    this.clearPermissionCache();
    return result;
  }

  async checkPermission(payload: PermissionLinkPayload): Promise<boolean> {
    const requestCheck = () =>
      apiFetch<boolean>(`${permissionApiLink}/check`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

    if (typeof window === 'undefined') {
      return requestCheck();
    }

    const cacheKey = `${payload.apiLink}:${payload.actionName.toUpperCase()}`;
    const now = Date.now();
    const cached = this.permissionCache.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      return cached.promise;
    }

    const promise = requestCheck().catch((error) => {
      this.permissionCache.delete(cacheKey);
      throw error;
    });

    this.permissionCache.set(cacheKey, {
      expiresAt: now + PERMISSION_CACHE_TTL_MS,
      promise,
    });

    return promise;
  }
}

export const permissionService = new PermissionService();
