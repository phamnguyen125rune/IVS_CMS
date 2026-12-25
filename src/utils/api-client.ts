import { getBackendApiBaseUrl } from '@/utils/backend-url';

const isServer = typeof window === 'undefined';
let refreshPromise: Promise<boolean> | null = null;

async function tryRefreshSession(): Promise<boolean> {
  if (isServer) return false;
  if (!refreshPromise) {
    refreshPromise = fetch('/api/auth/refresh', {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
    })
      .then((res) => res.ok)
      .catch(() => false)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

function shouldAttemptRefresh(path: string): boolean {
  if (isServer) return false;
  return !(
    path.startsWith('/api/auth/') ||
    path.startsWith('/api/v1/auth/login') ||
    path.startsWith('/api/v1/auth/refresh') ||
    path.startsWith('/api/v1/auth/mfa/') ||
    path.startsWith('/api/v1/auth/forgot-password/') ||
    path.startsWith('/api/v1/auth/oauth/') ||
    path.startsWith('/api/v1/security/public-policy')
  );
}

export class ApiError extends Error {
  status: number;
  info?: unknown;

  constructor(message: string, status: number, info?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.info = info;
  }
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  // Client: Gọi relative path để Middleware bắt và làm Proxy
  // Server: Gọi thẳng Java backend
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const url = isServer ? `${getBackendApiBaseUrl()}${cleanPath}` : cleanPath;

  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  // Ở Client, Middleware (proxy.ts) sẽ lo việc đính kèm token. Chỉ xử lý gắn token trực tiếp trên Server Component.
  if (isServer) {
    try {
      const { cookies } = await import('next/headers');
      const cookieStore = await cookies();
      const token = cookieStore.get('session_token')?.value;
      const deviceId = cookieStore.get('device_id')?.value;

      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      if (deviceId) {
        headers.set('X-Device-Id', deviceId);
      }
    } catch {
      console.warn('Unable to access cookies on server-side request');
    }
  }

  return finishFetch<T>(url, cleanPath, options, headers, true);
}

async function finishFetch<T>(
  url: string,
  cleanPath: string,
  options: RequestInit,
  headers: Headers,
  allowRefreshRetry: boolean
): Promise<T> {
  const fetchOptions: RequestInit = {
    ...options,
    headers,
  };

  try {
    const res = await fetch(url, fetchOptions);

    if (res.status === 401 && allowRefreshRetry && shouldAttemptRefresh(cleanPath)) {
      const refreshed = await tryRefreshSession();
      if (refreshed) {
        return finishFetch<T>(url, cleanPath, options, headers, false);
      }
    }

    if (!res.ok) {
      let errorInfo;
      try {
        errorInfo = await res.json();
      } catch {
        errorInfo = null;
      }
      const errorMessage = errorInfo?.message || `HTTP error! status: ${res.status}`;
      console.error(`[API ERROR] ${res.status} ${url}:`, errorInfo);
      throw new ApiError(errorMessage, res.status, errorInfo);
    }

    if (res.status === 204) {
      return {} as T;
    }

    const text = await res.text();

    if (!text) {
      return {} as T;
    }

    try {
      return JSON.parse(text) as T;
    } catch {
      return text as T;
    }
  } catch (error) {
    if (error instanceof ApiError) throw error;
    console.error(`[CONNECTION ERROR] Failed to fetch ${url}:`, error);
    throw new ApiError('Không thể kết nối đến backend', 503);
  }
}
