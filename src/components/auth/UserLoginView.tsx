'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { LogIn, Mail } from 'lucide-react';
import TurnstileWidget from '@/components/shared/TurnstileWidget';
import { securityService } from '@/services/security.service';
import type { PublicSecurityPolicy } from '@/types/security.type';

export default function UserLoginView() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const language = typeof params?.language === 'string' ? params.language : 'vi';
  const callbackUrl = searchParams.get('callbackUrl') || `/${language}/bai-viet`;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [publicPolicy, setPublicPolicy] = useState<PublicSecurityPolicy | null>(null);
  const [failedLoginCount, setFailedLoginCount] = useState(0);
  const [requireLoginCaptcha, setRequireLoginCaptcha] = useState(false);
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaResetSignal, setCaptchaResetSignal] = useState(0);
  const [mfaTicket, setMfaTicket] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [mfaMode, setMfaMode] = useState<'none' | 'verify'>('none');

  const showLoginCaptcha = Boolean(
    publicPolicy?.captchaEnabled &&
    publicPolicy.captchaSiteKey &&
    (publicPolicy.captchaLoginMode === 'ALWAYS' ||
      (publicPolicy.captchaLoginMode === 'AFTER_FAILS' &&
        (failedLoginCount >= publicPolicy.captchaLoginFailThreshold || requireLoginCaptcha)))
  );

  const handleCaptchaVerify = useCallback((token: string) => setCaptchaToken(token), []);
  const handleCaptchaExpire = useCallback(() => setCaptchaToken(''), []);

  useEffect(() => {
    let active = true;
    securityService
      .getPublicPolicy()
      .then((policy) => {
        if (active) setPublicPolicy(policy);
      })
      .catch(() => {
        if (active) setPublicPolicy(null);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = window.setTimeout(() => setCountdown((v) => v - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [countdown]);

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (showLoginCaptcha && !captchaToken) {
      setError('Vui lòng hoàn thành xác minh CAPTCHA.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          loginId: email.trim(),
          password,
          ...(showLoginCaptcha ? { captchaToken } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || 'Email hoặc mật khẩu không đúng.');
      }
      if (data?.mfaRequired && data?.mfaTicket) {
        setMfaTicket(data.mfaTicket);
        setMfaCode('');
        setNotice('');
        setCountdown(60);
        setMfaMode('verify');
        return;
      }
      if (data?.mfaSetupRequired) {
        throw new Error(
          'Vai trò của bạn bắt buộc thiết lập 2FA. Vui lòng đăng nhập tại trang quản trị để kích hoạt.'
        );
      }
      setFailedLoginCount(0);
      setRequireLoginCaptcha(false);
      setCaptchaToken('');
      router.push(callbackUrl);
      router.refresh();
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : 'Đăng nhập thất bại.';
      setFailedLoginCount((count) => count + 1);
      if (/captcha/i.test(message)) {
        setRequireLoginCaptcha(true);
      }
      setCaptchaToken('');
      setCaptchaResetSignal((value) => value + 1);
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyMfa = async (event: React.FormEvent) => {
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
      setMfaMode('none');
      setMfaTicket('');
      setMfaCode('');
      router.push(callbackUrl);
      router.refresh();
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
      const res = await fetch('/api/auth/mfa/resend', {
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

  const handleGoogleLogin = () => {
    sessionStorage.setItem('oauth_callback_url', callbackUrl);
    const backendUrl =
      process.env.NEXT_PUBLIC_BACKEND_API_URL ||
      process.env.NEXT_PUBLIC_BACKEND_URL ||
      'http://localhost:8080';
    window.location.href = `${backendUrl}/oauth2/authorization/google`;
  };

  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 text-center">
          <h1 className="font-display text-2xl font-bold text-slate-900">Đăng nhập thành viên</h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Đăng nhập để bình luận và tương tác trên bài viết
          </p>
        </div>

        <button
          type="button"
          onClick={handleGoogleLogin}
          className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
        >
          <Mail size={16} className="text-red-500" />
          Đăng nhập bằng Google
        </button>

        <div className="my-6 flex items-center gap-3 text-xs text-slate-400">
          <div className="h-px flex-1 bg-slate-200" />
          <span>hoặc</span>
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        {mfaMode === 'verify' ? (
          <form onSubmit={handleVerifyMfa} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Mã xác thực 6 số gửi qua Email
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                autoFocus
                required
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-center font-mono text-sm tracking-[0.2em] text-slate-900 outline-none focus:border-blue-500"
              />
            </div>
            {error && <p className="text-xs text-red-600">{error}</p>}
            {notice && <p className="text-xs text-emerald-700">{notice}</p>}
            <button
              type="submit"
              disabled={loading || mfaCode.length !== 6}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
            >
              <LogIn size={16} />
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
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Email</label>
              <input
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                required
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Mật khẩu</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500"
              />
            </div>
            {showLoginCaptcha && publicPolicy && (
              <div className="flex justify-center">
                <TurnstileWidget
                  siteKey={publicPolicy.captchaSiteKey}
                  onVerify={handleCaptchaVerify}
                  onExpire={handleCaptchaExpire}
                  onError={handleCaptchaExpire}
                  resetSignal={captchaResetSignal}
                  theme="light"
                />
              </div>
            )}
            {error && <p className="text-xs text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
            >
              <LogIn size={16} />
              {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
