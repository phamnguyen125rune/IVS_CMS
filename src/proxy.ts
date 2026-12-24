import { NextResponse, type NextRequest } from 'next/server';
import { getBackendApiBaseUrl } from '@/utils/backend-url';

const SUPPORTED_LOCALES = ['vi', 'en', 'ja'] as const;
const DEFAULT_LOCALE = 'vi';
type Locale = (typeof SUPPORTED_LOCALES)[number];

const PROTECTED_PATHS = ['/admin', '/users', '/profile'];
const PUBLIC_FILE_REGEX = /\.(.*)$/;

interface Menu {
  menuId: number;
  parentId: number | null;
  title: string;
  url: string;
  visible: boolean;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. PROXY API SANG JAVA: Đính kèm HttpOnly Cookie vào Header Authorization
  if (pathname.startsWith('/api/v1')) {
    const token = request.cookies.get('session_token')?.value;
    const headers = new Headers(request.headers);

    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }

    const backendUrl = getBackendApiBaseUrl();
    return NextResponse.rewrite(new URL(`${backendUrl}${pathname}${request.nextUrl.search}`), {
      request: { headers },
    });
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
  const pathWithoutLocale = `/${pathname.split('/').slice(2).join('/')}`;
  const isProtected = PROTECTED_PATHS.some((p) => pathWithoutLocale.startsWith(p));

  // Yêu cầu đăng nhập
  if (isProtected && !token) {
    const loginUrl = new URL(`/${locale}/login`, request.url);
    loginUrl.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(loginUrl);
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
