import { NextResponse } from 'next/server';
import { getBackendApiBaseUrl } from '@/utils/backend-url';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const backendUrl = getBackendApiBaseUrl();

  try {
    const response = await fetch(`${backendUrl}/api/v1/appearance/client/events`, {
      headers: {
        Accept: 'text/event-stream',
      },
      cache: 'no-store',
    });

    if (!response.ok || !response.body) {
      return NextResponse.json(
        { message: 'Không thể đăng ký kênh cập nhật giao diện.' },
        { status: response.status || 503 }
      );
    }

    return new Response(response.body, {
      headers: {
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'Content-Type': 'text/event-stream; charset=utf-8',
        'X-Accel-Buffering': 'no',
      },
    });
  } catch {
    return NextResponse.json(
      { message: 'Không thể kết nối realtime đến backend.' },
      { status: 503 }
    );
  }
}
