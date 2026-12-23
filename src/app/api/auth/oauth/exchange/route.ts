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
    const body = await request.json();
    const code = typeof body?.code === 'string' ? body.code.trim() : '';
    if (!code) {
      return NextResponse.json({ message: 'Thiếu mã xác thực Google' }, { status: 400 });
    }

    const cookieStore = await cookies();
    const deviceId = getOrCreateDeviceId(request, cookieStore);
    const backendUrl = getBackendApiBaseUrl();

    const backendRes = await fetch(`${backendUrl}/api/v1/auth/oauth/exchange`, {
      method: 'POST',
      headers: buildForwardedHeaders(request, deviceId),
      body: JSON.stringify({ code }),
      cache: 'no-store',
    });

    const payload = await backendRes.json().catch(() => ({}));
    if (!backendRes.ok) {
      return NextResponse.json(
        { message: payload?.message || 'Đăng nhập Google thất bại.' },
        { status: backendRes.status }
      );
    }

    const authData = payload as AuthResponse;
    if (authData.mfaRequired || authData.mfaSetupRequired) {
      return NextResponse.json({
        mfaRequired: Boolean(authData.mfaRequired),
        mfaSetupRequired: Boolean(authData.mfaSetupRequired),
        mfaTicket: authData.mfaTicket,
      });
    }

    if (!authData.access_token) {
      return NextResponse.json(
        { message: 'Phản hồi đăng nhập Google không hợp lệ' },
        { status: 500 }
      );
    }

    setSessionCookies(cookieStore, authData.access_token, authData.expires_in, 'lax', false);
    forwardBackendAuthCookies(backendRes, cookieStore);

    return NextResponse.json({
      user: authData.user,
      mfaSetupRecommended: Boolean(authData.mfaSetupRecommended),
      mfaGraceDeadline: authData.mfaGraceDeadline ?? null,
    });
  } catch {
    return NextResponse.json({ message: 'Đăng nhập Google thất bại.' }, { status: 500 });
  }
}
