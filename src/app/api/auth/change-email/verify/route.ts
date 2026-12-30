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

export async function PUT(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('session_token')?.value;
    if (!token) {
      return NextResponse.json({ message: 'Bạn chưa đăng nhập' }, { status: 401 });
    }

    const body = await request.json();
    const deviceId = getOrCreateDeviceId(request, cookieStore);
    const backendUrl = getBackendApiBaseUrl();

    const backendRes = await fetch(`${backendUrl}/api/v1/auth/change-email/verify`, {
      method: 'PUT',
      headers: {
        ...buildForwardedHeaders(request, deviceId),
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
      cache: 'no-store',
    });

    const payload = await backendRes.json().catch(() => ({}));
    if (!backendRes.ok) {
      return NextResponse.json(
        { message: payload?.message || 'Mã xác thực không hợp lệ' },
        { status: backendRes.status }
      );
    }

    const authData = payload as AuthResponse;
    if (authData.access_token) {
      setSessionCookies(cookieStore, authData.access_token, authData.expires_in, 'lax', false);
      forwardBackendAuthCookies(backendRes, cookieStore);
    }

    return NextResponse.json({
      user: authData.user,
      email: authData.user?.email ?? body?.newEmail,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Có lỗi kết nối đến máy chủ';
    return NextResponse.json({ message }, { status: 500 });
  }
}
