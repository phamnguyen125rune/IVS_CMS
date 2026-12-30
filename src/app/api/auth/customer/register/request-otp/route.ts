import { NextResponse } from 'next/server';
import { getBackendApiBaseUrl } from '@/utils/backend-url';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const backendUrl = getBackendApiBaseUrl();
    const backendRes = await fetch(`${backendUrl}/api/v1/auth/customer/register/request-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
    });

    if (backendRes.ok) {
      return NextResponse.json({ message: 'Đã gửi mã xác thực đến email của bạn.' });
    }
    const payload = await backendRes.json().catch(() => ({}));
    return NextResponse.json(
      { message: payload?.message || 'Không gửi được mã xác thực đăng ký' },
      { status: backendRes.status }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Có lỗi kết nối đến máy chủ';
    return NextResponse.json({ message }, { status: 500 });
  }
}
