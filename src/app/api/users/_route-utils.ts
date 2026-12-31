import { NextResponse } from 'next/server';
import { ApiError } from '@/utils/api-client';

export function parseUserId(value: string) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError('ID người dùng không hợp lệ', 400);
  }
  return id;
}

export async function parseJsonBody(request: Request): Promise<Record<string, unknown>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ApiError('Dữ liệu JSON không hợp lệ', 400);
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError('Dữ liệu JSON không hợp lệ', 400);
  }
  return body as Record<string, unknown>;
}

export function parseUserIds(value: unknown): number[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new ApiError('Danh sách ID không được để trống', 400);
  }
  if (value.length > 100) {
    throw new ApiError('Chỉ được thao tác tối đa 100 mục mỗi lần', 400);
  }
  const uniqueIds = new Set<number>();
  for (const item of value) {
    if (typeof item !== 'number' || !Number.isSafeInteger(item) || item <= 0) {
      throw new ApiError('ID người dùng không hợp lệ', 400);
    }
    uniqueIds.add(item);
  }
  return Array.from(uniqueIds);
}

export function handleUserRouteError(error: unknown) {
  if (error instanceof ApiError) {
    const response = NextResponse.json({ message: error.message }, { status: error.status });
    if (error.status === 401) {
      response.cookies.delete('session_token');
      response.cookies.delete('must_change_password');
    }
    return response;
  }

  const message = error instanceof Error ? error.message : 'Lỗi hệ thống';
  return NextResponse.json({ message }, { status: 500 });
}
