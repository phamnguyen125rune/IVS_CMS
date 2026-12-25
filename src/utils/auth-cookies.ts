import crypto from 'node:crypto';
import type { ReadonlyRequestCookies } from 'next/dist/server/web/spec-extension/adapters/request-cookies';

export const DEVICE_ID_COOKIE = 'device_id';
const DEVICE_COOKIE_MAX_AGE = 365 * 24 * 60 * 60;

export function getOrCreateDeviceId(request: Request, cookieStore: ReadonlyRequestCookies): string {
  const fromHeader = request.headers.get('x-device-id')?.trim();
  const fromCookie = cookieStore.get(DEVICE_ID_COOKIE)?.value?.trim();
  const existing = fromHeader || fromCookie;
  if (existing) {
    return existing.replace(/[^a-zA-Z0-9._:-]/g, '').slice(0, 128) || crypto.randomUUID();
  }
  const generated = crypto.randomUUID();
  cookieStore.set(DEVICE_ID_COOKIE, generated, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: DEVICE_COOKIE_MAX_AGE,
  });
  return generated;
}

export function buildForwardedHeaders(
  request: Request,
  deviceId: string,
  extra: Record<string, string> = {}
): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Device-Id': deviceId,
    ...extra,
  };
  const userAgent = request.headers.get('user-agent');
  if (userAgent) {
    headers['User-Agent'] = userAgent;
  }
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) {
    headers['X-Forwarded-For'] = forwardedFor;
  }
  return headers;
}

export function getSetCookieHeaders(response: Response): string[] {
  const headersWithGetSetCookie = response.headers as Headers & {
    getSetCookie?: () => string[];
  };
  if (typeof headersWithGetSetCookie.getSetCookie === 'function') {
    return headersWithGetSetCookie.getSetCookie();
  }
  const raw = response.headers.get('set-cookie');
  return raw ? [raw] : [];
}

function parseSetCookie(raw: string): { name: string; value: string; maxAge?: number } | null {
  const parts = raw.split(';').map((part) => part.trim());
  const first = parts[0];
  if (!first) return null;
  const eqIdx = first.indexOf('=');
  if (eqIdx <= 0) return null;
  const name = first.slice(0, eqIdx).trim();
  const value = first.slice(eqIdx + 1);
  let maxAge: number | undefined;
  for (let i = 1; i < parts.length; i++) {
    const part = parts[i];
    if (part.toLowerCase().startsWith('max-age=')) {
      const parsed = Number(part.slice(8).trim());
      if (Number.isFinite(parsed)) {
        maxAge = Math.floor(parsed);
      }
    }
  }
  return { name, value, maxAge };
}

export function forwardBackendAuthCookies(
  backendResponse: Response,
  cookieStore: ReadonlyRequestCookies
): void {
  const rawCookies = getSetCookieHeaders(backendResponse);
  for (const raw of rawCookies) {
    const parsed = parseSetCookie(raw);
    if (!parsed) continue;
    if (parsed.name === 'refresh_token') {
      if (!parsed.value || (parsed.maxAge !== undefined && parsed.maxAge <= 0)) {
        cookieStore.delete('refresh_token');
      } else {
        cookieStore.set('refresh_token', parsed.value, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          path: '/',
          maxAge: parsed.maxAge ?? 7 * 86400,
        });
      }
    } else if (parsed.name === DEVICE_ID_COOKIE && parsed.value) {
      cookieStore.set(DEVICE_ID_COOKIE, parsed.value, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: parsed.maxAge ?? DEVICE_COOKIE_MAX_AGE,
      });
    }
  }
}

export function setSessionCookies(
  cookieStore: ReadonlyRequestCookies,
  accessToken: string,
  expiresIn: number | undefined,
  sameSite: 'strict' | 'lax' = 'lax',
  mustChangePassword = false
): number {
  const sessionMaxAge =
    typeof expiresIn === 'number' && Number.isFinite(expiresIn) && expiresIn > 0
      ? Math.floor(expiresIn)
      : 86400;

  cookieStore.set('session_token', accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite,
    path: '/',
    maxAge: sessionMaxAge,
  });

  if (mustChangePassword) {
    cookieStore.set('must_change_password', 'true', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite,
      path: '/',
      maxAge: sessionMaxAge,
    });
  } else {
    cookieStore.delete('must_change_password');
  }

  return sessionMaxAge;
}
