import { NextResponse } from 'next/server';
import { userService } from '@/services/user.service';
import { handleUserRouteError, parseJsonBody, parseUserIds } from '../_route-utils';

export async function PUT(request: Request) {
  try {
    const body = await parseJsonBody(request);
    const ids = parseUserIds(body.ids);
    const status = body.status;
    if (status !== 'ACTIVE' && status !== 'LOCKED') {
      return NextResponse.json({ message: 'Trạng thái không hợp lệ' }, { status: 400 });
    }
    await userService.updateUsersStatus(ids, status);
    return NextResponse.json({ message: 'Cập nhật trạng thái thành công' });
  } catch (error) {
    return handleUserRouteError(error);
  }
}
