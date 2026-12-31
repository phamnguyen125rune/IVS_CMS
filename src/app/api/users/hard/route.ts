import { NextResponse } from 'next/server';
import { userService } from '@/services/user.service';
import { handleUserRouteError, parseJsonBody, parseUserIds } from '../_route-utils';

export async function DELETE(request: Request) {
  try {
    const body = await parseJsonBody(request);
    await userService.hardDeleteUsers(parseUserIds(body.ids));
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return handleUserRouteError(error);
  }
}
