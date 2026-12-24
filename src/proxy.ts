import { NextResponse, type NextRequest } from 'next/server';
import { getBackendApiBaseUrl } from '@/utils/backend-url';

const SUPPORTED_LOCALES = ['vi', 'en', 'ja'] as const;
const DEFAULT_LOCALE = 'vi';
type Locale = (typeof SUPPORTED_LOCALES)[number];

const PROTECTED_PATHS = ['/admin', '/users', '/profile'];
const PUBLIC_FILE_REGEX = /\.(.*)$/;
const DEVICE_COOKIE_MAX_AGE = 365 * 24 * 60 * 60;

interface RefreshPayload {
  access_token?: string;
  expires_in?: number;
}

interface Menu {
  menuId: number;
  parentId: number | null;
  title: string;
  url: string;
  visible: boolean;
}

function getSetCookieHeaders(response: Response): string[] {
  const headersWithGetSetCookie = response.headers as Headers & {
    getSetCookie?: () => string[];
  };
  if (typeof headersWithGetSetCookie.getSetCookie === 'function') {
    return headersWithGetSetCookie.getSetCookie();
  }
  const raw = response.headers.get('set-cookie');
  return raw ? [raw] : [];
}

function parseRefreshCookie(rawCookies: string[]): { value: string; maxAge: number } | null {
  for (const raw of rawCookies) {
    const parts = raw.split(';').map((part) => part.trim());
    const first = parts[0];
    if (!first || !first.startsWith('refresh_token=')) continue;
    const value = first.slice('refresh_token='.length);
    if (!value) continue;
    let maxAge = 7 * 86400;
    for (let i = 1; i < parts.length; i++) {
      if (parts[i].toLowerCase().startsWith('max-age=')) {
        const parsed = Number(parts[i].slice(8).trim());
        if (Number.isFinite(parsed) && parsed > 0) {
          maxAge = Math.floor(parsed);
        }
      }
    }
    return { value, maxAge };
  }
  return null;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. PROXY API SANG JAVA: Đính kèm HttpOnly Cookie vào Header Authorization & Device ID
  if (pathname.startsWith('/api/v1')) {
    const token = request.cookies.get('session_token')?.value;
    const existingDeviceId = request.cookies.get('device_id')?.value;
    const deviceId = existingDeviceId || crypto.randomUUID();
    const headers = new Headers(request.headers);

    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    headers.set('X-Device-Id', deviceId);

    const backendUrl = getBackendApiBaseUrl();
    const response = NextResponse.rewrite(
      new URL(`${backendUrl}${pathname}${request.nextUrl.search}`),
      { request: { headers } }
    );
    if (!existingDeviceId) {
      response.cookies.set('device_id', deviceId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: DEVICE_COOKIE_MAX_AGE,
      });
    }
    return response;
  }

  // 2. Bỏ qua không cần kiểm tra nếu là API nội bộ khác hoặc tài nguyên tĩnh
  if (
    pathname.startsWith('/api') ||
    pathname.startsWith('/_next') ||
    PUBLIC_FILE_REGEX.test(pathname)
  ) {
    return NextResponse.next();
  }

  // Chuyển hướng URL nếu phát hiện thiếu ngôn ngữ
  const pathnameHasLocale = SUPPORTED_LOCALES.some(
    (locale) => pathname.startsWith(`/${locale}/`) || pathname === `/${locale}`
  );

  if (!pathnameHasLocale) {
    const acceptLanguage = request.headers.get('accept-language') ?? '';
    const preferredLocale = detectLocale(acceptLanguage);
    const redirectUrl = new URL(`/${preferredLocale}${pathname}`, request.url);
    redirectUrl.search = request.nextUrl.search;
    return NextResponse.redirect(redirectUrl);
  }

  const locale = pathname.split('/')[1] as Locale;
  const token = request.cookies.get('session_token')?.value;
  const refreshToken = request.cookies.get('refresh_token')?.value;
  const pathWithoutLocale = `/${pathname.split('/').slice(2).join('/')}`;
  const isProtected = PROTECTED_PATHS.some((p) => pathWithoutLocale.startsWith(p));

  // Yêu cầu đăng nhập — nếu access token đã hết hạn nhưng còn refresh_token thì tự làm mới trước
  if (isProtected && !token) {
    if (refreshToken) {
      const existingDeviceId = request.cookies.get('device_id')?.value;
      const deviceId = existingDeviceId || crypto.randomUUID();
      try {
        const backendUrl = getBackendApiBaseUrl();
        const refreshHeaders: Record<string, string> = {
          Cookie: `refresh_token=${refreshToken}; device_id=${deviceId}`,
          'X-Device-Id': deviceId,
        };
        const userAgent = request.headers.get('user-agent');
        if (userAgent) refreshHeaders['User-Agent'] = userAgent;

        const refreshRes = await fetch(`${backendUrl}/api/v1/auth/refresh`, {
          method: 'GET',
          headers: refreshHeaders,
          cache: 'no-store',
        });

        if (refreshRes.ok) {
          const data = (await refreshRes.json().catch(() => ({}))) as RefreshPayload;
          if (data.access_token) {
            const accessMaxAge =
              typeof data.expires_in === 'number' &&
              Number.isFinite(data.expires_in) &&
              data.expires_in > 0
                ? Math.floor(data.expires_in)
                : 86400;

            const response = NextResponse.next();
            response.cookies.set('session_token', data.access_token, {
              httpOnly: true,
              secure: process.env.NODE_ENV === 'production',
              sameSite: 'lax',
              path: '/',
              maxAge: accessMaxAge,
            });
            const rotatedRefresh = parseRefreshCookie(getSetCookieHeaders(refreshRes));
            if (rotatedRefresh) {
              response.cookies.set('refresh_token', rotatedRefresh.value, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'lax',
                path: '/',
                maxAge: rotatedRefresh.maxAge,
              });
            }
            if (!existingDeviceId) {
              response.cookies.set('device_id', deviceId, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'lax',
                path: '/',
                maxAge: DEVICE_COOKIE_MAX_AGE,
              });
            }
            return response;
          }
        }
      } catch {
        // Fallback to login redirect if backend is unreachable.
      }
    }

    const loginUrl = new URL(`/${locale}/login`, request.url);
    loginUrl.searchParams.set('callbackUrl', pathname);
    const redirectResponse = NextResponse.redirect(loginUrl);
    if (refreshToken) {
      redirectResponse.cookies.delete('refresh_token');
    }
    return redirectResponse;
  }

  // Chuyển thẳng về trang cấu hình nếu đã login
  if (pathWithoutLocale.startsWith('/login') && token) {
    return NextResponse.redirect(new URL(`/${locale}/profile`, request.url));
  }

  // Kiểm tra menu có đang bị ẩn không
  if (!isProtected) {
    const hasAccess = await checkMenuAccess(pathWithoutLocale);

    if (!hasAccess) {
      return NextResponse.rewrite(new URL(`/${locale}/not-found`, request.url));
    }
  }

  return NextResponse.next();
}

async function checkMenuAccess(pathname: string): Promise<boolean> {
  try {
    const backendUrl = getBackendApiBaseUrl();

    const response = await fetch(`${backendUrl}/api/v1/menus`, {
      cache: 'no-store',
    });

    if (!response.ok) {
      return true;
    }

    const menus: Menu[] = await response.json();

    const normalizePath = (path: string) => {
      const normalized = path.replace(/\/+$/, '');
      return normalized || '/';
    };

    const currentPath = normalizePath(pathname);

    const matchedMenu = menus.find((menu) => {
      const menuPath = normalizePath(menu.url);

      return (
        currentPath === menuPath ||
        (menuPath !== '/' && currentPath.startsWith(`${menuPath}/`))
      );
    });

    // Không thuộc menu nào thì không chặn
    if (!matchedMenu) {
      return true;
    }

    // Menu visible = false thì chặn truy cập
    return matchedMenu.visible;
  } catch (error) {
    console.error('Không thể kiểm tra trạng thái menu:', error);

    return true;
  }
}

function detectLocale(acceptLanguage: string): Locale {
  const langs = acceptLanguage
    .split(',')
    .map((part) => part.trim().split(';')[0].trim().substring(0, 2).toLowerCase());
  for (const lang of langs) {
    if (SUPPORTED_LOCALES.includes(lang as Locale)) {
      return lang as Locale;
    }
  }
  return DEFAULT_LOCALE;
}

export const config = {
  // LƯU Ý: Xóa 'api' khỏi regex bỏ qua để Middleware có thể bắt và proxy được request /api/v1
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
