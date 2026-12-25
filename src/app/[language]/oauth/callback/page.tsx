'use client';

import { FormEvent, Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

interface MfaSetupTicketResponse {
  secret: string;
  otpauthUri: string;
  issuer: string;
}

function OAuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [step, setStep] = useState<'exchanging' | 'mfa-verify' | 'mfa-setup'>('exchanging');
  const [mfaTicket, setMfaTicket] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [setupData, setSetupData] = useState<MfaSetupTicketResponse | null>(null);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = window.setTimeout(() => setCountdown((v) => v - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [countdown]);

  const completeRedirect = () => {
    const savedTarget = sessionStorage.getItem('oauth_callback_url');
    sessionStorage.removeItem('oauth_callback_url');
    router.replace(savedTarget || '/vi/bai-viet');
    router.refresh();
  };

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
        if (cancelled) return;
        if (data?.mfaRequired && data?.mfaTicket) {
          setMfaTicket(data.mfaTicket);
          setCountdown(60);
          setStep('mfa-verify');
          return;
        }
        if (data?.mfaSetupRequired && data?.mfaTicket) {
          setMfaTicket(data.mfaTicket);
          const beginRes = await fetch('/api/auth/mfa/setup-ticket/begin', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mfaTicket: data.mfaTicket }),
          });
          const beginData = await beginRes.json().catch(() => ({}));
          if (!beginRes.ok) {
            throw new Error(beginData?.message || 'Không thể khởi tạo thiết lập 2FA.');
          }
          if (cancelled) return;
          setSetupData(beginData as MfaSetupTicketResponse);
          setCountdown(60);
          setStep('mfa-setup');
          return;
        }
        completeRedirect();
      })
      .catch((reason) => {
        if (!cancelled) {
          setError(reason instanceof Error ? reason.message : 'Đăng nhập Google thất bại.');
        }
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const handleVerifyMfa = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/mfa/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mfaTicket, code: mfaCode.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || 'Mã xác thực 2FA không hợp lệ.');
      }
      completeRedirect();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Xác thực 2FA thất bại.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendMfa = async () => {
    if (countdown > 0) return;
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const endpoint =
        step === 'mfa-setup' ? '/api/auth/mfa/setup-ticket/begin' : '/api/auth/mfa/resend';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mfaTicket }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || 'Không thể gửi lại mã xác thực.');
      }
      setCountdown(60);
      setNotice('Đã gửi lại mã 6 số về email của bạn.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể gửi lại mã xác thực.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmSetup = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/mfa/setup-ticket/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mfaTicket, code: mfaCode.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || 'Không thể kích hoạt 2FA.');
      }
      completeRedirect();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Kích hoạt 2FA thất bại.');
    } finally {
      setLoading(false);
    }
  };

  if (step === 'mfa-verify') {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-6">
        <form
          onSubmit={handleVerifyMfa}
          className="w-full max-w-sm space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="text-center">
            <h1 className="text-lg font-bold text-slate-900">Xác thực 2 lớp qua Email</h1>
            <p className="mt-1 text-xs text-slate-500">
              Chúng tôi đã gửi mã 6 chữ số về email tài khoản của bạn.
            </p>
          </div>
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">
              {error}
            </div>
          )}
          {notice && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
              {notice}
            </div>
          )}
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={mfaCode}
            onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="000000"
            autoFocus
            required
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-center font-mono text-sm tracking-[0.2em] outline-none focus:border-blue-500"
          />
          <button
            type="submit"
            disabled={loading || mfaCode.length !== 6}
            className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {loading ? 'Đang xác minh...' : 'Xác nhận đăng nhập'}
          </button>
          <button
            type="button"
            disabled={countdown > 0 || loading}
            onClick={handleResendMfa}
            className="w-full text-center text-xs font-semibold text-blue-600 hover:underline disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline"
          >
            {countdown > 0 ? `Gửi lại mã sau ${countdown}s` : 'Gửi lại mã qua Email'}
          </button>
        </form>
      </div>
    );
  }

  if (step === 'mfa-setup' && setupData) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-6">
        <form
          onSubmit={handleConfirmSetup}
          className="w-full max-w-sm space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="text-center">
            <h1 className="text-lg font-bold text-slate-900">Bắt buộc bật xác thực 2 lớp</h1>
            <p className="mt-1 text-xs text-slate-500">
              Nhập mã 6 chữ số đã gửi về <strong>{setupData.secret}</strong> để hoàn tất.
            </p>
          </div>
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">
              {error}
            </div>
          )}
          {notice && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
              {notice}
            </div>
          )}
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={mfaCode}
            onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="000000"
            autoFocus
            required
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-center font-mono text-sm tracking-[0.2em] outline-none focus:border-blue-500"
          />
          <button
            type="submit"
            disabled={loading || mfaCode.length !== 6}
            className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {loading ? 'Đang kích hoạt...' : 'Kích hoạt và đăng nhập'}
          </button>
          <button
            type="button"
            disabled={countdown > 0 || loading}
            onClick={handleResendMfa}
            className="w-full text-center text-xs font-semibold text-blue-600 hover:underline disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline"
          >
            {countdown > 0 ? `Gửi lại mã sau ${countdown}s` : 'Gửi lại mã qua Email'}
          </button>
        </form>
      </div>
    );
  }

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
