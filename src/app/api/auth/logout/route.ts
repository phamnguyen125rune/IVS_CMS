import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { DEVICE_ID_COOKIE, buildForwardedHeaders } from '@/utils/auth-cookies';
import { getBackendApiBaseUrl } from '@/utils/backend-url';

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('session_token')?.value;
    const refreshToken = cookieStore.get('refresh_token')?.value;
    const deviceId = cookieStore.get(DEVICE_ID_COOKIE)?.value || '';
    const backendUrl = getBackendApiBaseUrl();

    if (token) {
      try {
        const headers = buildForwardedHeaders(request, deviceId, {
          Authorization: `Bearer ${token}`,
          ...(refreshToken ? { Cookie: `refresh_token=${refreshToken}` } : {}),
        });
        await fetch(`${backendUrl}/api/v1/auth/logout`, {
          method: 'POST',
          headers,
          cache: 'no-store',
        });
      } catch {
        // Best-effort backend revocation; still clear local session cookies.
      }
    }

    cookieStore.delete('session_token');
    cookieStore.delete('refresh_token');
    cookieStore.delete('must_change_password');
    return NextResponse.json({ message: 'Đăng xuất thành công' });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi hệ thống';
    return NextResponse.json({ message }, { status: 500 });
  }
}
