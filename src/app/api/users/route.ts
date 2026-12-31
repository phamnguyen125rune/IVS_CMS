import { NextResponse } from 'next/server';
import { userService } from '@/services/user.service';
import { UserCreateRequest } from '@/types/user.type';
import { handleUserRouteError, parseJsonBody, parseUserIds } from './_route-utils';

const DEFAULT_USER_PAGE_SIZE = 10;
const MAX_USER_PAGE_SIZE = 100;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawPage = Number(searchParams.get('page') || '1');
    const rawSize = Number(searchParams.get('size') || String(DEFAULT_USER_PAGE_SIZE));
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.trunc(rawPage) : 1;
    const size =
      Number.isFinite(rawSize) && rawSize >= 1
        ? Math.min(Math.trunc(rawSize), MAX_USER_PAGE_SIZE)
        : DEFAULT_USER_PAGE_SIZE;

    return NextResponse.json(await userService.getUsers(page, size));
  } catch (error) {
    return handleUserRouteError(error);
  }
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as UserCreateRequest;
    return NextResponse.json(await userService.createUser(payload), { status: 201 });
  } catch (error) {
    return handleUserRouteError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const body = await parseJsonBody(request);
    await userService.softDeleteUsers(parseUserIds(body.ids));
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return handleUserRouteError(error);
  }
}
