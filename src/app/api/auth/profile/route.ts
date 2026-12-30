import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { userService } from '@/services/user.service';
import { ApiError } from '@/utils/api-client';

export async function GET() {
  const cookieStore = await cookies();
  if (!cookieStore.get('session_token')?.value) {
    return NextResponse.json({ authenticated: false });
  }

  try {
    const profile = await userService.getMyProfile();
    return NextResponse.json(profile);
  } catch (err: unknown) {
    if (err instanceof ApiError) {
      if (err.status === 401) {
        const response = NextResponse.json({ authenticated: false });
        response.cookies.delete('session_token');
        response.cookies.delete('must_change_password');
        return response;
      }
      return authErrorResponse(err);
    }
    const message = err instanceof Error ? err.message : 'Không thể tải hồ sơ';
    return NextResponse.json({ message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const payload = await request.json();
    const profile = await userService.updateMyProfile(payload);
    return NextResponse.json(profile);
  } catch (err: unknown) {
    if (err instanceof ApiError) {
      return authErrorResponse(err);
    }
    const message = err instanceof Error ? err.message : 'Không thể cập nhật hồ sơ';
    return NextResponse.json({ message }, { status: 500 });
  }
}

function authErrorResponse(err: ApiError) {
  const response = NextResponse.json({ message: err.message }, { status: err.status });
  if ([401, 403, 404].includes(err.status)) {
    response.cookies.delete('session_token');
    response.cookies.delete('must_change_password');
  }
  return response;
}
