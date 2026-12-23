import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

import type { AuthResponse } from '@/types';
import { apiFetch, ApiError } from '@/utils/api-client';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const code = typeof body?.code === 'string' ? body.code.trim() : '';
    if (!code) {
      return NextResponse.json({ message: 'Thiếu mã xác thực Google' }, { status: 400 });
    }

    const authData = await apiFetch<AuthResponse>('/api/v1/auth/oauth/exchange', {
      method: 'POST',
      body: JSON.stringify({ code }),
    });

    const sessionMaxAge =
      typeof authData.expires_in === 'number' &&
      Number.isFinite(authData.expires_in) &&
      authData.expires_in > 0
        ? Math.floor(authData.expires_in)
        : 86400;

    const cookieStore = await cookies();
    cookieStore.set('session_token', authData.access_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: sessionMaxAge,
    });
    cookieStore.delete('must_change_password');

    return NextResponse.json({ user: authData.user });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ message: error.message }, { status: error.status });
    }
    return NextResponse.json({ message: 'Đăng nhập Google thất bại.' }, { status: 500 });
  }
}
