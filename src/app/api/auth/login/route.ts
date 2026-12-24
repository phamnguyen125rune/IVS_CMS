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

const DEFAULT_USER_PASSWORD = '123456';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const loginId = typeof body?.loginId === 'string' ? body.loginId : '';
    const password = typeof body?.password === 'string' ? body.password : '';
    const captchaToken = typeof body?.captchaToken === 'string' ? body.captchaToken : undefined;

    if (!loginId || !password) {
      return NextResponse.json(
        { message: 'Tên đăng nhập và mật khẩu không được để trống' },
        { status: 400 }
      );
    }

    const cookieStore = await cookies();
    const deviceId = getOrCreateDeviceId(request, cookieStore);
    const backendUrl = getBackendApiBaseUrl();

    const backendRes = await fetch(`${backendUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: buildForwardedHeaders(request, deviceId),
      body: JSON.stringify({
        loginId,
        password,
        ...(captchaToken ? { captchaToken } : {}),
      }),
      cache: 'no-store',
    });

    const payload = await backendRes.json().catch(() => ({}));
    if (!backendRes.ok) {
      return NextResponse.json(
        { message: payload?.message || 'Đăng nhập không thành công' },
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
      return NextResponse.json({ message: 'Phản hồi đăng nhập không hợp lệ' }, { status: 500 });
    }

    const mustChangePassword = password === DEFAULT_USER_PASSWORD;
    setSessionCookies(
      cookieStore,
      authData.access_token,
      authData.expires_in,
      'lax',
      mustChangePassword
    );
    forwardBackendAuthCookies(backendRes, cookieStore);

    return NextResponse.json({
      user: authData.user,
      mustChangePassword,
      mfaSetupRecommended: Boolean(authData.mfaSetupRecommended),
      mfaGraceDeadline: authData.mfaGraceDeadline ?? null,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Có lỗi kết nối đến máy chủ';
    return NextResponse.json({ message }, { status: 500 });
  }
}
