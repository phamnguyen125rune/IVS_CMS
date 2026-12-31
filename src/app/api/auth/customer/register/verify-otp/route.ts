import { NextResponse } from 'next/server';
import { getBackendApiBaseUrl } from '@/utils/backend-url';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const backendUrl = getBackendApiBaseUrl();
    const backendRes = await fetch(`${backendUrl}/api/v1/auth/customer/register/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
    });

    const payload = await backendRes.json().catch(() => ({}));
    if (!backendRes.ok) {
      return NextResponse.json(
        { message: payload?.message || 'Mã xác thực không hợp lệ hoặc đã hết hạn' },
        { status: backendRes.status }
      );
    }
    return NextResponse.json(payload, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Có lỗi kết nối đến máy chủ';
    return NextResponse.json({ message }, { status: 500 });
  }
}
