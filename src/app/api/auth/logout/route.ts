import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getBackendApiBaseUrl } from '@/utils/backend-url';

export async function POST() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('session_token')?.value;
    const backendUrl = getBackendApiBaseUrl();

    if (token) {
      try {
        await fetch(`${backendUrl}/api/v1/auth/logout`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: 'no-store',
        });
      } catch {
        // Best-effort backend revocation; still clear local session cookies.
      }
    }

    cookieStore.delete('session_token');
    cookieStore.delete('must_change_password');
    return NextResponse.json({ message: 'Đăng xuất thành công' });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi hệ thống';
    return NextResponse.json({ message }, { status: 500 });
  }
}
