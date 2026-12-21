import { NextResponse } from 'next/server';

import {
  getMapLocationDetails,
  isGoogleMapsUrl,
  isShortGoogleMapsUrl,
} from '@/utils/map-embed-url';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_REDIRECTS = 6;

function isAllowedRedirectUrl(url: URL): boolean {
  if (
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    (url.port && url.port !== '443')
  ) {
    return false;
  }

  if (url.hostname === 'maps.app.goo.gl') {
    return true;
  }

  if (url.hostname === 'goo.gl') {
    return url.pathname.startsWith('/maps');
  }

  return /(?:^|\.)google\.[a-z.]+$/i.test(url.hostname);
}

async function followMapRedirects(startUrl: URL): Promise<URL> {
  let currentUrl = startUrl;
  const visited = new Set<string>();

  for (let redirectCount = 0; redirectCount <= MAX_REDIRECTS; redirectCount += 1) {
    if (!isAllowedRedirectUrl(currentUrl)) {
      throw new Error('URL chuyển hướng không thuộc Google Maps.');
    }

    if (visited.has(currentUrl.href)) {
      throw new Error('Google Maps trả về vòng lặp chuyển hướng.');
    }
    visited.add(currentUrl.href);

    const response = await fetch(currentUrl, {
      redirect: 'manual',
      cache: 'no-store',
      headers: { Accept: 'text/html,application/xhtml+xml' },
      signal: AbortSignal.timeout(8000),
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      await response.body?.cancel();
      if (!location) {
        throw new Error('Không tìm thấy URL đích trong phản hồi chuyển hướng.');
      }

      currentUrl = new URL(location, currentUrl);
      continue;
    }

    if (!response.ok) {
      await response.body?.cancel();
      throw new Error(`Google Maps trả về lỗi HTTP ${response.status}.`);
    }

    await response.body?.cancel();
    return currentUrl;
  }

  throw new Error('Link Google Maps chuyển hướng quá nhiều lần.');
}

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ message: 'Dữ liệu JSON không hợp lệ.' }, { status: 400 });
  }

  const urlValue = payload && typeof payload === 'object' && 'url' in payload ? payload.url : null;
  if (typeof urlValue !== 'string' || urlValue.length > 4096) {
    return NextResponse.json(
      { message: 'Vui lòng cung cấp URL Google Maps hợp lệ.' },
      { status: 400 }
    );
  }

  let shortUrl: URL;
  try {
    shortUrl = new URL(urlValue.trim());
  } catch {
    return NextResponse.json({ message: 'URL Google Maps không hợp lệ.' }, { status: 400 });
  }

  if (!isShortGoogleMapsUrl(shortUrl.href)) {
    return NextResponse.json(
      { message: 'Chỉ hỗ trợ giải mã link maps.app.goo.gl hoặc goo.gl/maps.' },
      { status: 400 }
    );
  }

  try {
    const resolvedUrl = await followMapRedirects(shortUrl);
    if (!isGoogleMapsUrl(resolvedUrl.href)) {
      return NextResponse.json(
        { message: 'Link rút gọn không chuyển đến một trang Google Maps hợp lệ.' },
        { status: 422 }
      );
    }

    const { placeName, lat, lng } = getMapLocationDetails(resolvedUrl.href);
    const embedQuery = lat && lng ? `${lat},${lng}` : placeName;
    const isEmbedUrl =
      resolvedUrl.pathname.includes('/maps/embed') &&
      resolvedUrl.href.length > 45 &&
      !/[?&]pb=$/.test(resolvedUrl.href);
    if (!embedQuery && !isEmbedUrl) {
      return NextResponse.json(
        { message: 'Không thể xác định địa điểm từ URL Google Maps.' },
        { status: 422 }
      );
    }

    const embedUrl = isEmbedUrl
      ? resolvedUrl.href
      : `https://maps.google.com/maps?q=${encodeURIComponent(embedQuery ?? '')}&t=&z=16&ie=UTF8&iwloc=&output=embed`;

    return NextResponse.json({ embedUrl, placeName, lat, lng });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Không thể giải mã link Google Maps.';
    return NextResponse.json({ message }, { status: 502 });
  }
}
