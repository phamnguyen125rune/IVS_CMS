import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

import { buildForwardedHeaders, getOrCreateDeviceId } from '@/utils/auth-cookies';
import { getBackendApiBaseUrl } from '@/utils/backend-url';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const mfaTicket = typeof body?.mfaTicket === 'string' ? body.mfaTicket : '';
    if (!mfaTicket) {
      return NextResponse.json({ message: 'Thiếu phiên thiết lập 2FA' }, { status: 400 });
    }

    const cookieStore = await cookies();
    const deviceId = getOrCreateDeviceId(request, cookieStore);
    const backendUrl = getBackendApiBaseUrl();

    const backendRes = await fetch(`${backendUrl}/api/v1/auth/mfa/setup-ticket/begin`, {
      method: 'POST',
      headers: buildForwardedHeaders(request, deviceId),
      body: JSON.stringify({ mfaTicket }),
      cache: 'no-store',
    });

    const payload = await backendRes.json().catch(() => ({}));
    return NextResponse.json(payload, { status: backendRes.status });
  } catch {
    return NextResponse.json({ message: 'Không thể khởi tạo thiết lập 2FA' }, { status: 500 });
  }
}
