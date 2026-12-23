import { NextResponse } from 'next/server';
import { authService } from '@/services/auth.service';
import { ApiError } from '@/utils/api-client';

export async function POST(request: Request) {
  try {
    const { email, captchaToken } = await request.json();
    await authService.requestForgotPasswordOtp(
      email,
      typeof captchaToken === 'string' ? captchaToken : undefined
    );
    return NextResponse.json({ message: 'Đã gửi mã xác minh' });
  } catch (err: unknown) {
    if (err instanceof ApiError) {
      return NextResponse.json({ message: err.message }, { status: err.status });
    }
    const message = err instanceof Error ? err.message : 'Có lỗi kết nối đến máy chủ';
    return NextResponse.json({ message }, { status: 500 });
  }
}
