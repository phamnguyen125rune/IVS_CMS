'use client';

import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { Check, Eye, EyeOff, Globe2, Languages, Palette } from 'lucide-react';
import TurnstileWidget from '@/components/shared/TurnstileWidget';
import { permissionService } from '@/services/permission.service';
import { securityService } from '@/services/security.service';
import type { PublicSecurityPolicy } from '@/types/security.type';
import { clearUserSessionToken } from '@/utils/session-auth';
import ForgotPasswordModal from './ForgotPasswordModal';
import OtpVerificationModal from './OtpVerificationModal';

type MfaStep = 'mfa-verify' | 'mfa-setup' | null;

interface MfaSetupTicketResponse {
  secret: string;
  otpauthUri: string;
  issuer: string;
}

interface UserLoginResponse {
  mustChangePassword?: boolean;
  mfaRequired?: boolean;
  mfaSetupRequired?: boolean;
  mfaTicket?: string;
  mfaSetupRecommended?: boolean;
  mfaGraceDeadline?: string | null;
  mfaRecoveryCodes?: string[];
  accessToken?: string;
  user?: {
    role?: {
      name?: string | null;
    } | null;
  };
}

export default function AuthPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const language = (params?.language as string) || 'vi';
  const callbackUrl = searchParams.get('callbackUrl');
  const lockedReason = searchParams.get('reason') === 'locked';

  const [loginId, setLoginId] = useState('cms@gmail.com');
  const [loginPassword, setLoginPassword] = useState('123456');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [selectedTheme, setSelectedTheme] = useState('default');
  const [selectedLanguage, setSelectedLanguage] = useState(language);
  const [mfaStep, setMfaStep] = useState<MfaStep>(null);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [error, setError] = useState<string | null>(
    lockedReason ? 'Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.' : null
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [publicPolicy, setPublicPolicy] = useState<PublicSecurityPolicy | null>(null);
  const [failedLoginCount, setFailedLoginCount] = useState(0);
  const [requireLoginCaptcha, setRequireLoginCaptcha] = useState(false);
  const [loginCaptchaToken, setLoginCaptchaToken] = useState('');
  const [loginCaptchaResetSignal, setLoginCaptchaResetSignal] = useState(0);
  const [mfaTicket, setMfaTicket] = useState('');
  const [mfaSetupData, setMfaSetupData] = useState<MfaSetupTicketResponse | null>(null);

  const showLoginCaptcha = Boolean(
    publicPolicy?.captchaEnabled &&
    publicPolicy.captchaSiteKey &&
    (publicPolicy.captchaLoginMode === 'ALWAYS' ||
      (publicPolicy.captchaLoginMode === 'AFTER_FAILS' &&
        (failedLoginCount >= publicPolicy.captchaLoginFailThreshold || requireLoginCaptcha)))
  );

  const handleLoginCaptchaVerify = useCallback((token: string) => setLoginCaptchaToken(token), []);
  const handleLoginCaptchaExpire = useCallback(() => setLoginCaptchaToken(''), []);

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
    if (lockedReason) {
      clearUserSessionToken();
    }
  }, [lockedReason]);

  const request = async <T,>(url: string, options: RequestInit): Promise<T> => {
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.message || 'Có lỗi xảy ra, vui lòng thử lại');
    }
    return data as T;
  };

  const resetFeedback = () => {
    setError(null);
    setNotice(null);
  };

  const closeMfaModal = () => {
    setMfaStep(null);
    setMfaTicket('');
    setMfaSetupData(null);
    resetFeedback();
  };

  const finishAuthenticatedLogin = (data: UserLoginResponse) => {
    setFailedLoginCount(0);
    setRequireLoginCaptcha(false);
    setLoginCaptchaToken('');
    setMfaTicket('');
    setMfaSetupData(null);
    setMfaStep(null);
    permissionService.clearPermissionCache();
    clearUserSessionToken();
    const isAdmin = isAdminRoleName(data.user?.role?.name);
    const profilePath = `/${language}/admin/ho-so`;
    const defaultPath = isAdmin ? callbackUrl || `/${language}/admin/tai-khoan` : profilePath;

    router.refresh();
    router.push(data.mustChangePassword || data.mfaSetupRecommended ? profilePath : defaultPath);
  };

  const handleLogin = async (event: FormEvent) => {
    event.preventDefault();
    resetFeedback();
    if (showLoginCaptcha && !loginCaptchaToken) {
      setError('Vui lòng hoàn thành xác minh CAPTCHA.');
      return;
    }
    setIsLoading(true);
    try {
      const data = await request<UserLoginResponse>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          loginId,
          password: loginPassword,
          ...(showLoginCaptcha ? { captchaToken: loginCaptchaToken } : {}),
        }),
      });
      if (data.mfaRequired && data.mfaTicket) {
        setMfaTicket(data.mfaTicket);
        setMfaStep('mfa-verify');
        return;
      }
      if (data.mfaSetupRequired && data.mfaTicket) {
        setMfaTicket(data.mfaTicket);
        const setup = await request<MfaSetupTicketResponse>('/api/auth/mfa/setup-ticket/begin', {
          method: 'POST',
          body: JSON.stringify({ mfaTicket: data.mfaTicket }),
        });
        setMfaSetupData(setup);
        setMfaStep('mfa-setup');
        return;
      }
      finishAuthenticatedLogin(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Đăng nhập không thành công';
      setFailedLoginCount((count) => count + 1);
      if (/captcha/i.test(message)) {
        setRequireLoginCaptcha(true);
      }
      setLoginCaptchaToken('');
      setLoginCaptchaResetSignal((value) => value + 1);
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyMfa = async (code: string) => {
    resetFeedback();
    setIsLoading(true);
    try {
      const endpoint =
        mfaStep === 'mfa-setup' ? '/api/auth/mfa/setup-ticket/confirm' : '/api/auth/mfa/verify';
      const data = await request<UserLoginResponse>(endpoint, {
        method: 'POST',
        body: JSON.stringify({ mfaTicket, code: code.trim() }),
      });
      finishAuthenticatedLogin(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : mfaStep === 'mfa-setup'
            ? 'Không thể xác nhận thiết lập 2FA'
            : 'Mã xác thực 6 số không hợp lệ'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendMfa = async () => {
    resetFeedback();
    setIsLoading(true);
    try {
      const endpoint =
        mfaStep === 'mfa-setup' ? '/api/auth/mfa/setup-ticket/begin' : '/api/auth/mfa/resend';
      await request(endpoint, {
        method: 'POST',
        body: JSON.stringify({ mfaTicket }),
      });
      setNotice('Đã gửi lại mã 6 số về email của bạn.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể gửi lại mã xác thực');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="relative min-h-screen bg-[#0f172a] px-4 py-10 text-slate-900">
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-xl flex-col items-center justify-center gap-4">
        {/* Top-right default selectors for Theme & Language */}
        <div className="flex w-full max-w-[448px] flex-wrap items-center justify-end gap-2">
          <label className="relative flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/90 px-2.5 py-1.5 text-xs text-slate-200">
            <Palette size={14} className="shrink-0 text-sky-400" />
            <span className="sr-only">Chọn giao diện</span>
            <select
              value={selectedTheme}
              onChange={(event) => setSelectedTheme(event.target.value)}
              aria-label="Chọn giao diện"
              className="cursor-pointer bg-transparent pr-1 text-xs font-medium text-slate-100 outline-none"
            >
              <option value="default" className="bg-slate-800 text-slate-100">
                Giao diện: Mặc định
              </option>
            </select>
          </label>

          <label className="relative flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/90 px-2.5 py-1.5 text-xs text-slate-200">
            <Languages size={14} className="shrink-0 text-sky-400" />
            <span className="sr-only">Chọn ngôn ngữ</span>
            <select
              value={selectedLanguage}
              onChange={(event) => setSelectedLanguage(event.target.value)}
              aria-label="Chọn ngôn ngữ"
              className="cursor-pointer bg-transparent pr-1 text-xs font-medium text-slate-100 outline-none"
            >
              <option value="vi" className="bg-slate-800 text-slate-100">
                Tiếng Việt
              </option>
            </select>
          </label>
        </div>

        <section className="w-full max-w-[448px] rounded-2xl bg-white px-8 py-8 shadow-2xl shadow-blue-950/30">
          <div className="text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-xl bg-blue-600 text-3xl font-bold text-white shadow-lg shadow-blue-600/30">
              C
            </div>
            <h1 className="mt-5 text-2xl font-bold text-slate-950">Đăng nhập nhân sự</h1>
            <p className="mt-2 text-sm text-slate-500">Dành cho nhân viên và quản lý CMS</p>
          </div>

          {error && !mfaStep && !forgotOpen && <Alert tone="error" message={error} />}
          {notice && !mfaStep && !forgotOpen && <Alert tone="success" message={notice} />}

          <form className="mt-8 space-y-5" onSubmit={handleLogin}>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">
                Email hoặc mã nhân viên
              </span>
              <input
                type="text"
                value={loginId}
                onChange={(event) => setLoginId(event.target.value)}
                className={inputClass}
                placeholder="cms@gmail.com hoặc EMP0001"
                required
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Mật khẩu</span>
              <div className="relative">
                <input
                  type={showLoginPassword ? 'text' : 'password'}
                  value={loginPassword}
                  onChange={(event) => setLoginPassword(event.target.value)}
                  className={`${inputClass} pr-12`}
                  placeholder="Nhập mật khẩu"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPassword((value) => !value)}
                  aria-label={showLoginPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  title={showLoginPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  {showLoginPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>

            <div className="flex justify-start text-sm">
              <button
                type="button"
                onClick={() => {
                  resetFeedback();
                  setForgotOpen(true);
                }}
                className="font-medium text-blue-600 hover:text-blue-700"
              >
                Quên mật khẩu?
              </button>
            </div>

            {showLoginCaptcha && publicPolicy && (
              <div className="flex justify-center">
                <TurnstileWidget
                  siteKey={publicPolicy.captchaSiteKey}
                  onVerify={handleLoginCaptchaVerify}
                  onExpire={handleLoginCaptchaExpire}
                  onError={handleLoginCaptchaExpire}
                  resetSignal={loginCaptchaResetSignal}
                  theme="light"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="flex h-12 w-full items-center justify-center rounded-lg bg-blue-600 px-4 text-base font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-400"
            >
              {isLoading ? 'Đang xử lý...' : 'Đăng nhập'}
            </button>

            <p className="text-center text-xs text-slate-400">
              Tài khoản demo: <span className="font-semibold text-slate-600">cms@gmail.com</span> /{' '}
              <span className="font-semibold text-slate-600">123456</span>
            </p>
            <p className="text-center text-sm text-slate-500">
              Khách hàng?{' '}
              <Link
                href={`/${language}/dang-nhap`}
                className="font-semibold text-blue-600 hover:text-blue-700"
              >
                Đăng nhập khách hàng
              </Link>
            </p>
          </form>
        </section>

        <Link
          href={`/${language}`}
          className="flex items-center gap-2 text-sm font-medium text-sky-200 hover:text-white"
        >
          <Globe2 size={16} />
          Quay lại website khách hàng
        </Link>
      </div>

      {/* Shared OTP Modal for Admin 2FA verify / forced setup */}
      <OtpVerificationModal
        open={mfaStep !== null}
        title={mfaStep === 'mfa-setup' ? 'Bắt buộc bật xác thực 2 lớp' : 'Xác thực 2 lớp qua Email'}
        subtitle={
          mfaStep === 'mfa-setup' && mfaSetupData
            ? `Nhập mã 6 chữ số đã gửi về ${mfaSetupData.secret} để hoàn tất.`
            : 'Chúng tôi đã gửi mã 6 chữ số về email tài khoản của bạn.'
        }
        submitLabel={mfaStep === 'mfa-setup' ? 'Kích hoạt và đăng nhập' : 'Xác nhận đăng nhập'}
        loading={isLoading}
        error={error}
        notice={notice}
        onClose={closeMfaModal}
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
          setNotice('Bạn có thể đăng nhập bằng mật khẩu mới.');
        }}
      />
    </main>
  );
}

function isAdminRoleName(roleName?: string | null) {
  const normalizedRoleName = roleName?.trim().toUpperCase();
  return normalizedRoleName === 'ADMIN' || normalizedRoleName === 'SUPER_ADMIN';
}

function Alert({ tone, message }: { tone: 'error' | 'success'; message: string }) {
  const isError = tone === 'error';
  return (
    <div
      className={`mt-5 flex items-start gap-2 rounded-lg border px-3 py-2 text-sm ${
        isError
          ? 'border-red-200 bg-red-50 text-red-600'
          : 'border-emerald-200 bg-emerald-50 text-emerald-700'
      }`}
    >
      {!isError && <Check size={16} className="mt-0.5 shrink-0" />}
      <span>{message}</span>
    </div>
  );
}

const inputClass =
  'h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-base text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100';
