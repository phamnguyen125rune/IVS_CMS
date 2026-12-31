import { NextResponse } from 'next/server';
import { userService } from '@/services/user.service';
import { handleUserRouteError, parseJsonBody, parseUserIds } from '../_route-utils';

export async function PUT(request: Request) {
  try {
    const body = await parseJsonBody(request);
    await userService.restoreUsers(parseUserIds(body.ids));
    return NextResponse.json({ message: 'Khôi phục tài khoản thành công' });
  } catch (error) {
    return handleUserRouteError(error);
  }
}
