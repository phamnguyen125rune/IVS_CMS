'use client';

import { Suspense, useEffect, useState } from 'react';
import { usePathname, useParams, useRouter, useSearchParams } from 'next/navigation';
import { localizePath } from '@/components/navigation/LocalizedLink';
import {
  ADMIN_NAV_ITEMS,
  ADMIN_PERMISSION_ITEMS,
  ADMIN_VIEW_ACTION,
} from '@/config/admin-navigation';
import { permissionService } from '@/services/permission.service';

function AdminRouteGuardContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const params = useParams();
  const router = useRouter();

  const language = typeof params?.language === 'string' ? params.language : 'vi';
  const currentTab = searchParams.get('tab') || '';

  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const redirectToFallback = async () => {
      const permissions = await Promise.all(
        ADMIN_PERMISSION_ITEMS.map(async (route) => {
          try {
            return await permissionService.checkPermission({
              apiLink: route.apiLink,
              actionName: ADMIN_VIEW_ACTION,
            });
          } catch (error) {
            console.error(`Check permission failed: ${route.apiLink}`, error);
            return false;
          }
        })
      );

      if (cancelled) return;

      const hasAnyPermission = permissions.some((permission) => permission === true);
      if (hasAnyPermission) {
        router.replace(localizePath('/admin/ho-so', language));
        return;
      }

      router.replace(localizePath('/', language));
    };

    const checkRoutePermission = async () => {
      setChecking(true);

      try {
        const adminBasePath = localizePath('/admin', language);
        const isAdminSubRoute = pathname.startsWith(`${adminBasePath}/`);

        const matchedByPath = ADMIN_NAV_ITEMS.filter((route) => {
          const href = localizePath(route.path, language);
          return pathname === href || pathname.startsWith(`${href}/`);
        });
        const effectiveTab = currentTab || 'general';
        const currentRoute =
          matchedByPath.find((route) => route.tab && route.tab === effectiveTab) ??
          matchedByPath.find((route) => !route.tab) ??
          matchedByPath[0];

        // Route ngoài /admin/* (vd: /users) hoặc chính /admin (server redirect sang /admin/tong-quan)
        if (!currentRoute) {
          if (!isAdminSubRoute) {
            if (!cancelled) setChecking(false);
            return;
          }

          await redirectToFallback();
          return;
        }

        if (!currentRoute.requiresPermission) {
          if (!cancelled) setChecking(false);
          return;
        }

        let currentPermission = false;
        try {
          currentPermission = await permissionService.checkPermission({
            apiLink: currentRoute.apiLink,
            actionName: ADMIN_VIEW_ACTION,
          });
        } catch (error) {
          console.error('Check current route permission failed:', error);
          currentPermission = false;
        }

        if (currentPermission) {
          if (!cancelled) setChecking(false);
          return;
        }

        await redirectToFallback();
      } catch (error) {
        console.error('Permission check failed:', error);
        if (!cancelled) {
          router.replace(localizePath('/', language));
        }
      } finally {
        if (!cancelled) {
          setChecking(false);
        }
      }
    };

    checkRoutePermission();

    return () => {
      cancelled = true;
    };
  }, [pathname, currentTab, language, router]);

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center">Đang kiểm tra quyền...</div>
    );
  }

  return <>{children}</>;
}

export default function AdminRouteGuard({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">Đang kiểm tra quyền...</div>
      }
    >
      <AdminRouteGuardContent>{children}</AdminRouteGuardContent>
    </Suspense>
  );
}
