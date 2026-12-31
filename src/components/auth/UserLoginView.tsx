'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Check, Eye, EyeOff, LogIn, Mail, UserPlus } from 'lucide-react';
import TurnstileWidget from '@/components/shared/TurnstileWidget';
import { securityService } from '@/services/security.service';
import type { PublicSecurityPolicy } from '@/types/security.type';
import ForgotPasswordModal from './ForgotPasswordModal';
import OtpVerificationModal from './OtpVerificationModal';

export default function UserLoginView() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const language = typeof params?.language === 'string' ? params.language : 'vi';
  const callbackUrl = searchParams.get('callbackUrl') || `/${language}/bai-viet`;
  const registeredSuccess = searchParams.get('registered') === '1';
  const registeredEmail = searchParams.get('email') || '';

  const [loginId, setLoginId] = useState(registeredEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(
    registeredSuccess ? 'Tạo tài khoản thành công! Bạn có thể đăng nhập ngay.' : ''
  );
  const [publicPolicy, setPublicPolicy] = useState<PublicSecurityPolicy | null>(null);
  const [failedLoginCount, setFailedLoginCount] = useState(0);
  const [requireLoginCaptcha, setRequireLoginCaptcha] = useState(false);
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaResetSignal, setCaptchaResetSignal] = useState(0);
  const [mfaTicket, setMfaTicket] = useState('');
  const [mfaOpen, setMfaOpen] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);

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

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setNotice('');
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
          loginId: loginId.trim(),
          password,
          ...(showLoginCaptcha ? { captchaToken } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || 'Tài khoản hoặc mật khẩu không đúng.');
      }
      if (data?.mfaRequired && data?.mfaTicket) {
        setMfaTicket(data.mfaTicket);
        setMfaOpen(true);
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

  const handleVerifyMfa = async (code: string) => {
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/mfa/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mfaTicket, code: code.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || 'Mã xác thực 2FA không hợp lệ.');
      }
      setMfaOpen(false);
      setMfaTicket('');
      router.push(callbackUrl);
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Xác thực 2FA thất bại.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendMfa = async () => {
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

  const registerHref = callbackUrl
    ? `/${language}/dang-ky?callbackUrl=${encodeURIComponent(callbackUrl)}`
    : `/${language}/dang-ky`;

  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-surface-secondary px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 shadow-sm">
        <div className="mb-6 text-center">
          <h1 className="font-display text-2xl font-bold text-text">Đăng nhập thành viên</h1>
          <p className="mt-1.5 text-sm text-text-secondary">
            Đăng nhập để bình luận và tương tác trên bài viết
          </p>
        </div>

        {notice && !mfaOpen && !forgotOpen && (
          <div className="mb-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
            <Check size={15} className="mt-0.5 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {/* Form Tài khoản / Mật khẩu đặt lên trên */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-text">Email</label>
            <input
              type="email"
              value={loginId}
              onChange={(e) => setLoginId(e.target.value)}
              placeholder="name@example.com"
              required
              className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-text outline-none transition placeholder:text-text-placeholder focus:border-primary"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-text">Mật khẩu</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 pr-11 text-sm text-text outline-none transition placeholder:text-text-placeholder focus:border-primary"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-text-muted hover:text-text"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={() => {
                setError('');
                setNotice('');
                setForgotOpen(true);
              }}
              className="text-xs font-semibold text-primary hover:underline"
            >
              Quên mật khẩu?
            </button>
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

          {error && !mfaOpen && !forgotOpen && <p className="text-xs text-error">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-50"
          >
            <LogIn size={16} />
            {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>

        <div className="my-6 flex items-center gap-3 text-xs text-text-muted">
          <div className="h-px flex-1 bg-border" />
          <span>hoặc</span>
          <div className="h-px flex-1 bg-border" />
        </div>

        {/* Nút Đăng nhập Google chuyển xuống dưới */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-text transition-colors hover:bg-hover"
        >
          <Mail size={16} className="text-red-500" />
          Đăng nhập bằng Google
        </button>

        {/* Nút Tạo tài khoản mới */}
        <div className="mt-5 text-center">
          <Link
            href={registerHref}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface-secondary px-4 py-2.5 text-sm font-semibold text-text transition-colors hover:bg-hover"
          >
            <UserPlus size={16} className="text-primary" />
            Tạo tài khoản mới
          </Link>
        </div>
      </div>

      {/* Shared OTP Modal for Client 2FA login */}
      <OtpVerificationModal
        open={mfaOpen}
        title="Xác thực đăng nhập"
        subtitle="Nhập mã 6 chữ số gửi qua email để hoàn tất đăng nhập."
        submitLabel="Xác nhận đăng nhập"
        loading={loading}
        error={error || null}
        notice={notice || null}
        onClose={() => {
          setMfaOpen(false);
          setMfaTicket('');
          setError('');
        }}
        onVerify={handleVerifyMfa}
        onResend={handleResendMfa}
      />

      {/* Shared Forgot Password Modal */}
      <ForgotPasswordModal
        open={forgotOpen}
        initialEmail={loginId.includes('@') ? loginId : ''}
        publicPolicy={publicPolicy}
        onClose={() => setForgotOpen(false)}
        onSuccess={(email) => {
          setLoginId(email);
          setNotice('Đặt lại mật khẩu thành công. Bạn có thể đăng nhập bằng mật khẩu mới.');
        }}
      />
    </div>
  );
}
