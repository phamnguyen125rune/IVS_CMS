'use client';

import { useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';

import { useToast } from '@/components/ui';
import { permissionService } from '@/services/permission.service';

const REDIRECT_DELAY_MS = 1400;
const RELOAD_DELAY_MS = 1200;

export default function SessionEventsListener() {
  const toast = useToast();
  const router = useRouter();
  const params = useParams();
  const language = typeof params?.language === 'string' ? params.language : 'vi';

  useEffect(() => {
    if (typeof EventSource === 'undefined') return;

    let actionTimer: number | null = null;
    let handled = false;
    const eventSource = new EventSource('/api/auth/session-events');

    const parseMessage = (event: MessageEvent<string>, fallback: string) => {
      try {
        const payload = JSON.parse(event.data) as { message?: string };
        return payload?.message || fallback;
      } catch {
        return fallback;
      }
    };

    const handleForceLogout = (event: MessageEvent<string>, fallback: string) => {
      if (handled) return;
      handled = true;
      eventSource.close();
      permissionService.clearPermissionCache();
      toast.error(parseMessage(event, fallback));

      void fetch('/api/auth/logout', { method: 'POST' }).catch(() => null);
      actionTimer = window.setTimeout(() => {
        router.replace(`/${language}/login`);
      }, REDIRECT_DELAY_MS);
    };

    const handleAccountLocked = (event: MessageEvent<string>) => {
      handleForceLogout(event, 'Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên.');
    };

    const handlePasswordReset = (event: MessageEvent<string>) => {
      handleForceLogout(
        event,
        'Mật khẩu tài khoản của bạn đã được đặt lại. Vui lòng đăng nhập lại.'
      );
    };

    const handlePermissionsUpdated = (event: MessageEvent<string>) => {
      if (handled) return;
      handled = true;
      eventSource.close();
      permissionService.clearPermissionCache();
      toast.info(
        parseMessage(event, 'Phân quyền tài khoản vừa được cập nhật. Đang tải lại trang...')
      );

      actionTimer = window.setTimeout(() => {
        window.location.reload();
      }, RELOAD_DELAY_MS);
    };

    eventSource.addEventListener('account_locked', handleAccountLocked);
    eventSource.addEventListener('password_reset', handlePasswordReset);
    eventSource.addEventListener('permissions_updated', handlePermissionsUpdated);

    return () => {
      if (actionTimer !== null) {
        window.clearTimeout(actionTimer);
      }
      eventSource.removeEventListener('account_locked', handleAccountLocked);
      eventSource.removeEventListener('password_reset', handlePasswordReset);
      eventSource.removeEventListener('permissions_updated', handlePermissionsUpdated);
      eventSource.close();
    };
  }, [language, router, toast]);

  return null;
}
