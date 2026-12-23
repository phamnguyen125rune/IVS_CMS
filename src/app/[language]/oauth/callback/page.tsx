'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

function OAuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState('');

  useEffect(() => {
    const code = searchParams.get('code');
    if (!code) {
      setError('Thiếu mã xác thực Google.');
      return;
    }

    let cancelled = false;
    fetch('/api/auth/oauth/exchange', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data?.message || 'Đăng nhập Google thất bại.');
        }
        if (data?.mfaRequired || data?.mfaSetupRequired) {
          throw new Error(
            'Tài khoản này yêu cầu xác thực 2FA. Vui lòng hoàn tất xác minh ở trang đăng nhập.'
          );
        }
        if (cancelled) return;
        const savedTarget = sessionStorage.getItem('oauth_callback_url');
        sessionStorage.removeItem('oauth_callback_url');
        router.replace(savedTarget || '/vi/bai-viet');
        router.refresh();
      })
      .catch((reason) => {
        if (!cancelled) {
          setError(reason instanceof Error ? reason.message : 'Đăng nhập Google thất bại.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [searchParams, router]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6 text-center">
      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-600">
          {error}
        </div>
      ) : (
        <p className="text-sm text-slate-500">Đang hoàn tất đăng nhập Google...</p>
      )}
    </div>
  );
}

export default function OAuthCallbackPage() {
  return (
    <Suspense
      fallback={<div className="py-20 text-center text-sm text-slate-400">Đang tải...</div>}
    >
      <OAuthCallbackContent />
    </Suspense>
  );
}
