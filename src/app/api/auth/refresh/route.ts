import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

import type { AuthResponse } from '@/types';
import {
  buildForwardedHeaders,
  forwardBackendAuthCookies,
  getOrCreateDeviceId,
  setSessionCookies,
} from '@/utils/auth-cookies';
import { getBackendApiBaseUrl } from '@/utils/backend-url';

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const refreshToken = cookieStore.get('refresh_token')?.value;
    if (!refreshToken) {
      return NextResponse.json({ message: 'Không có phiên làm mới' }, { status: 401 });
    }

    const deviceId = getOrCreateDeviceId(request, cookieStore);
    const backendUrl = getBackendApiBaseUrl();

    const backendRes = await fetch(`${backendUrl}/api/v1/auth/refresh`, {
      method: 'GET',
      headers: buildForwardedHeaders(request, deviceId, {
        Cookie: `refresh_token=${refreshToken}; device_id=${deviceId}`,
      }),
      cache: 'no-store',
    });

    const payload = await backendRes.json().catch(() => ({}));
    if (!backendRes.ok) {
      cookieStore.delete('session_token');
      cookieStore.delete('refresh_token');
      cookieStore.delete('must_change_password');
      return NextResponse.json(
        { message: payload?.message || 'Phiên đăng nhập đã hết hạn' },
        { status: 401 }
      );
    }

    const authData = payload as AuthResponse;
    if (!authData.access_token) {
      cookieStore.delete('session_token');
      cookieStore.delete('refresh_token');
      return NextResponse.json({ message: 'Không thể làm mới phiên đăng nhập' }, { status: 401 });
    }

    const mustChange = cookieStore.get('must_change_password')?.value === 'true';
    setSessionCookies(cookieStore, authData.access_token, authData.expires_in, 'lax', mustChange);
    forwardBackendAuthCookies(backendRes, cookieStore);

    return NextResponse.json({ ok: true, expiresIn: authData.expires_in ?? 86400 });
  } catch {
    return NextResponse.json(
      { message: 'Không thể kết nối máy chủ làm mới phiên' },
      { status: 500 }
    );
  }
}
