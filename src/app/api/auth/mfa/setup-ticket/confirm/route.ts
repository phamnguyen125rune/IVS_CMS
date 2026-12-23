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
    const mfaTicket = typeof body?.mfaTicket === 'string' ? body.mfaTicket : '';
    const code = typeof body?.code === 'string' ? body.code : '';
    if (!mfaTicket || !code) {
      return NextResponse.json({ message: 'Thiếu mã xác thực thiết lập 2FA' }, { status: 400 });
    }

    const cookieStore = await cookies();
    const deviceId = getOrCreateDeviceId(request, cookieStore);
    const backendUrl = getBackendApiBaseUrl();

    const backendRes = await fetch(`${backendUrl}/api/v1/auth/mfa/setup-ticket/confirm`, {
      method: 'POST',
      headers: buildForwardedHeaders(request, deviceId),
      body: JSON.stringify({ mfaTicket, code }),
      cache: 'no-store',
    });

    const payload = await backendRes.json().catch(() => ({}));
    if (!backendRes.ok) {
      return NextResponse.json(
        { message: payload?.message || 'Không thể xác nhận thiết lập 2FA' },
        { status: backendRes.status }
      );
    }

    const authData = payload as AuthResponse;
    if (!authData.access_token) {
      return NextResponse.json({ message: 'Phản hồi xác thực 2FA không hợp lệ' }, { status: 500 });
    }

    setSessionCookies(cookieStore, authData.access_token, authData.expires_in, 'lax', false);
    forwardBackendAuthCookies(backendRes, cookieStore);

    return NextResponse.json({
      user: authData.user,
      mfaRecoveryCodes: authData.mfaRecoveryCodes ?? [],
    });
  } catch {
    return NextResponse.json({ message: 'Không thể hoàn tất thiết lập 2FA' }, { status: 500 });
  }
}
