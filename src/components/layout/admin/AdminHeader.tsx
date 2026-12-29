'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, PanelLeftClose, PanelLeftOpen } from 'lucide-react';

import { localizePath } from '@/components/navigation/LocalizedLink';
import ThemeToggle from '@/components/theme/ThemeToggle';
import type { UserResponse } from '@/types/user.type';
import { resolveAssetUrl } from '@/utils/asset-url';
import type { AdminPageHeaderInfo } from './AdminPageHeaderContext';

interface AdminHeaderProps {
  language: string;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  pageHeader: AdminPageHeaderInfo | null;
}

export default function AdminHeader({
  language,
  sidebarOpen,
  onToggleSidebar,
  pageHeader,
}: AdminHeaderProps) {
  const router = useRouter();
  const [profile, setProfile] = useState<UserResponse | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const loadProfile = async () => {
      try {
        const res = await fetch('/api/auth/profile', {
          method: 'GET',
          cache: 'no-store',
        });

        if (res.status === 401) {
          if (!cancelled) {
            router.replace(localizePath('/login', language));
          }
          return;
        }

        if (!res.ok) return;

        const data = (await res.json()) as UserResponse;
        if (!cancelled) {
          setProfile(data);
          setAvatarFailed(false);
        }
      } catch {
        // Giữ fallback hiển thị an toàn khi không tải được hồ sơ
      }
    };

    loadProfile();

    return () => {
      cancelled = true;
    };
  }, [language, router]);

  const displayName = profile?.fullName?.trim() || profile?.email || 'Tài khoản';
  const roleName = profile?.role?.roleName?.trim() || 'Quản trị viên';
  const avatarSrc = !avatarFailed ? resolveAssetUrl(profile?.avatarUrl) : '';
  const initial = displayName.charAt(0).toUpperCase() || 'U';

  return (
    <header className="z-10 flex h-16 shrink-0 items-center justify-between border-b border-border bg-surface px-3 sm:px-4 lg:px-8">
      <div className="flex min-w-0 items-center gap-2 sm:gap-4">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="rounded-lg p-2 text-text transition-colors hover:bg-hover hover:text-primary"
          aria-label={sidebarOpen ? 'Thu gọn sidebar' : 'Mở rộng sidebar'}
        >
          {sidebarOpen ? <PanelLeftClose size={20} /> : <PanelLeftOpen size={20} />}
        </button>
        {pageHeader && (
          <div className="min-w-0 max-w-[42vw] border-l border-border pl-3 sm:max-w-none sm:pl-4">
            <h1 className="truncate text-sm leading-tight font-semibold text-text sm:text-base">
              {pageHeader.title}
            </h1>
            <p className="truncate text-xs text-text-secondary">{pageHeader.description}</p>
          </div>
        )}
      </div>

      <div className="flex items-center gap-4">
        <ThemeToggle />

        <Link
          href={localizePath('/admin/quan-ly-don-tu-van', language)}
          className="relative rounded-full p-2 text-text transition-colors hover:bg-hover hover:text-primary"
          aria-label="Thông báo và đơn tư vấn"
          title="Xem đơn tư vấn"
        >
          <Bell size={20} />
        </Link>

        <Link
          href={localizePath('/admin/ho-so', language)}
          className="flex shrink-0 items-center gap-2 border-l border-border pl-3 transition-opacity hover:opacity-85 sm:gap-3 sm:pl-4"
          title="Xem hồ sơ cá nhân"
        >
          <div className="hidden text-right sm:block">
            <p className="text-sm font-semibold text-text">{displayName}</p>
            <p className="text-xs text-text-secondary">{roleName}</p>
          </div>

          {avatarSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarSrc}
              alt={displayName}
              onError={() => setAvatarFailed(true)}
              className="h-9 w-9 shrink-0 rounded-full border border-border object-cover"
            />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-light font-bold text-primary-text">
              {initial}
            </div>
          )}
        </Link>
      </div>
    </header>
  );
}
