import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { getBackendApiBaseUrl } from '@/utils/backend-url';

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('session_token')?.value;
    if (!token) {
      return NextResponse.json({ message: 'Bạn chưa đăng nhập' }, { status: 401 });
    }

    const body = await request.json();
    const backendUrl = getBackendApiBaseUrl();
    const backendRes = await fetch(`${backendUrl}/api/v1/auth/change-email/request-otp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
      cache: 'no-store',
    });

    if (backendRes.ok) {
      return NextResponse.json({ message: 'Đã gửi mã xác thực đến email mới.' });
    }
    const payload = await backendRes.json().catch(() => ({}));
    return NextResponse.json(
      { message: payload?.message || 'Không gửi được mã xác thực đổi email' },
      { status: backendRes.status }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Có lỗi kết nối đến máy chủ';
    return NextResponse.json({ message }, { status: 500 });
  }
}
