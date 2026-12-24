'use client';

import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { FormEvent, KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe2,
  KeyRound,
  Mail,
  ShieldCheck,
  X,
} from 'lucide-react';
import TurnstileWidget from '@/components/shared/TurnstileWidget';
import { permissionService } from '@/services/permission.service';
import { securityService } from '@/services/security.service';
import type { PublicSecurityPolicy } from '@/types/security.type';
import { clearUserSessionToken } from '@/utils/session-auth';

type ModalStep =
  | 'forgot-email'
  | 'forgot-otp'
  | 'reset-password'
  | 'reset-success'
  | 'mfa-verify'
  | 'mfa-setup'
  | 'mfa-recovery-codes'
  | null;

interface ResetVerifyResponse {
  email: string;
  resetToken: string;
}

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

const emptyOtp = ['', '', '', '', '', ''];

export default function AuthPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const language = (params?.language as string) || 'vi';
  const callbackUrl = searchParams.get('callbackUrl');
  const lockedReason = searchParams.get('reason') === 'locked';

  const [loginId, setLoginId] = useState('cms@gmail.com');
  const [loginPassword, setLoginPassword] = useState('123456');
  const [forgotEmail, setForgotEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [otp, setOtp] = useState(emptyOtp);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [modalStep, setModalStep] = useState<ModalStep>(null);
  const [countdown, setCountdown] = useState(0);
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
  const [forgotCaptchaToken, setForgotCaptchaToken] = useState('');
  const [forgotCaptchaResetSignal, setForgotCaptchaResetSignal] = useState(0);
  const [mfaTicket, setMfaTicket] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [mfaSetupData, setMfaSetupData] = useState<MfaSetupTicketResponse | null>(null);
  const [mfaRecoveryCodes, setMfaRecoveryCodes] = useState<string[]>([]);
  const [pendingLoginResponse, setPendingLoginResponse] = useState<UserLoginResponse | null>(null);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  const otpValue = useMemo(() => otp.join(''), [otp]);

  const showLoginCaptcha = Boolean(
    publicPolicy?.captchaEnabled &&
    publicPolicy.captchaSiteKey &&
    (publicPolicy.captchaLoginMode === 'ALWAYS' ||
      (publicPolicy.captchaLoginMode === 'AFTER_FAILS' &&
        (failedLoginCount >= publicPolicy.captchaLoginFailThreshold || requireLoginCaptcha)))
  );
  const showForgotCaptcha = Boolean(
    publicPolicy?.captchaEnabled &&
    publicPolicy.captchaSiteKey &&
    publicPolicy.captchaForgotPassword
  );

  const handleLoginCaptchaVerify = useCallback((token: string) => setLoginCaptchaToken(token), []);
  const handleLoginCaptchaExpire = useCallback(() => setLoginCaptchaToken(''), []);
  const handleForgotCaptchaVerify = useCallback(
    (token: string) => setForgotCaptchaToken(token),
    []
  );
  const handleForgotCaptchaExpire = useCallback(() => setForgotCaptchaToken(''), []);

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
    if (countdown <= 0) {
      return;
    }
    const timer = window.setTimeout(() => setCountdown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [countdown]);

  useEffect(() => {
    if (modalStep === 'forgot-otp') {
      window.setTimeout(() => otpRefs.current[0]?.focus(), 80);
    }
  }, [modalStep]);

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

  const startOtpCountdown = () => setCountdown(60);

  const resetFeedback = () => {
    setError(null);
    setNotice(null);
  };

  const openModal = (step: ModalStep) => {
    resetFeedback();
    setOtp(emptyOtp);
    if (step === 'forgot-email' || step === 'forgot-otp') {
      setForgotCaptchaToken('');
      setForgotCaptchaResetSignal((value) => value + 1);
    }
    setModalStep(step);
  };

  const closeModal = () => {
    setModalStep(null);
    setOtp(emptyOtp);
    setCountdown(0);
    setForgotCaptchaToken('');
    resetFeedback();
  };

  const finishAuthenticatedLogin = (data: UserLoginResponse) => {
    setFailedLoginCount(0);
    setRequireLoginCaptcha(false);
    setLoginCaptchaToken('');
    setMfaTicket('');
    setMfaCode('');
    setMfaSetupData(null);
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
        setMfaCode('');
        openModal('mfa-verify');
        return;
      }
      if (data.mfaSetupRequired && data.mfaTicket) {
        setMfaTicket(data.mfaTicket);
        setMfaCode('');
        const setup = await request<MfaSetupTicketResponse>('/api/auth/mfa/setup-ticket/begin', {
          method: 'POST',
          body: JSON.stringify({ mfaTicket: data.mfaTicket }),
        });
        setMfaSetupData(setup);
        openModal('mfa-setup');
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

  const handleVerifyMfa = async (event: FormEvent) => {
    event.preventDefault();
    resetFeedback();
    setIsLoading(true);
    try {
      const data = await request<UserLoginResponse>('/api/auth/mfa/verify', {
        method: 'POST',
        body: JSON.stringify({ mfaTicket, code: mfaCode.trim() }),
      });
      finishAuthenticatedLogin(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Mã xác thực 2FA không hợp lệ');
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmMfaSetup = async (event: FormEvent) => {
    event.preventDefault();
    resetFeedback();
    setIsLoading(true);
    try {
      const data = await request<UserLoginResponse>('/api/auth/mfa/setup-ticket/confirm', {
        method: 'POST',
        body: JSON.stringify({ mfaTicket, code: mfaCode.trim() }),
      });
      if (Array.isArray(data.mfaRecoveryCodes) && data.mfaRecoveryCodes.length > 0) {
        setMfaRecoveryCodes(data.mfaRecoveryCodes);
        setPendingLoginResponse(data);
        openModal('mfa-recovery-codes');
        return;
      }
      finishAuthenticatedLogin(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xác nhận thiết lập 2FA');
    } finally {
      setIsLoading(false);
    }
  };

  const requestForgotOtp = async (event?: FormEvent) => {
    event?.preventDefault();
    resetFeedback();
    if (showForgotCaptcha && !forgotCaptchaToken) {
      setError('Vui lòng hoàn thành xác minh CAPTCHA.');
      return;
    }
    setIsLoading(true);

    try {
      await request('/api/auth/forgot-password/request-otp', {
        method: 'POST',
        body: JSON.stringify({
          email: forgotEmail,
          ...(showForgotCaptcha ? { captchaToken: forgotCaptchaToken } : {}),
        }),
      });
      setForgotCaptchaToken('');
      setForgotCaptchaResetSignal((value) => value + 1);
      startOtpCountdown();
      openModal('forgot-otp');
    } catch (err) {
      setForgotCaptchaToken('');
      setForgotCaptchaResetSignal((value) => value + 1);
      setError(err instanceof Error ? err.message : 'Không gửi được mã xác minh');
    } finally {
      setIsLoading(false);
    }
  };

  const verifyOtp = async () => {
    resetFeedback();
    if (otpValue.length !== 6) {
      setError('Vui lòng nhập đủ 6 chữ số OTP');
      return;
    }

    setIsLoading(true);
    try {
      const data = await request<ResetVerifyResponse>('/api/auth/forgot-password/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ email: forgotEmail, otp: otpValue }),
      });
      setResetToken(data.resetToken);
      openModal('reset-password');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Mã OTP không hợp lệ');
    } finally {
      setIsLoading(false);
    }
  };

  const resetForgotPassword = async (event: FormEvent) => {
    event.preventDefault();
    resetFeedback();

    if (newPassword !== confirmNewPassword) {
      setError('Mật khẩu xác nhận không khớp');
      return;
    }

    setIsLoading(true);
    try {
      await request('/api/auth/forgot-password/reset', {
        method: 'PUT',
        body: JSON.stringify({
          email: forgotEmail,
          resetToken,
          newPassword,
          confirmPassword: confirmNewPassword,
        }),
      });
      setNewPassword('');
      setConfirmNewPassword('');
      openModal('reset-success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không đặt lại được mật khẩu');
    } finally {
      setIsLoading(false);
    }
  };

  const resendOtp = async () => {
    if (countdown > 0) {
      return;
    }
    await requestForgotOtp();
  };

  const updateOtp = (index: number, value: string) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    const nextOtp = [...otp];
    nextOtp[index] = digit;
    setOtp(nextOtp);
    if (digit && index < emptyOtp.length - 1) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 6).split('');
    if (digits.length === 0) {
      return;
    }
    const nextOtp = emptyOtp.map((_, index) => digits[index] || '');
    setOtp(nextOtp);
    otpRefs.current[Math.min(digits.length, 5)]?.focus();
  };

  return (
    <main className="min-h-screen bg-[#0f172a] px-4 py-10 text-slate-900">
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-xl flex-col items-center justify-center gap-6">
        <section className="w-full max-w-[448px] rounded-2xl bg-white px-8 py-8 shadow-2xl shadow-blue-950/30">
          <BrandHeader title="Đăng nhập nhân sự" subtitle="Dành cho nhân viên và quản lý CMS" />

          {error && !modalStep && <Alert tone="error" message={error} />}
          {notice && !modalStep && <Alert tone="success" message={notice} />}

          <form className="mt-8 space-y-5" onSubmit={handleLogin}>
            <Field label="Email hoặc mã nhân viên">
              <input
                type="text"
                value={loginId}
                onChange={(event) => setLoginId(event.target.value)}
                className={inputClass}
                placeholder="cms@gmail.com hoặc EMP0001"
                required
              />
            </Field>
            <Field label="Mật khẩu">
              <PasswordInput
                value={loginPassword}
                onChange={setLoginPassword}
                placeholder="Nhập mật khẩu"
                visible={showLoginPassword}
                onToggle={() => setShowLoginPassword((value) => !value)}
              />
            </Field>
            <div className="flex justify-start text-sm">
              <button
                type="button"
                onClick={() => {
                  setForgotEmail(loginId.includes('@') ? loginId : '');
                  openModal('forgot-email');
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
            <PrimaryButton loading={isLoading}>Đăng nhập</PrimaryButton>
            <p className="text-center text-xs text-slate-400">
              Tài khoản demo: <span className="font-semibold text-slate-600">cms@gmail.com</span> /{' '}
              <span className="font-semibold text-slate-600">123456</span>
            </p>
            <p className="text-center text-sm text-slate-500">
              Khách hàng?{' '}
              <Link
                href={`/${language}/register`}
                className="font-semibold text-blue-600 hover:text-blue-700"
              >
                Đăng nhập bằng Google
              </Link>
            </p>
          </form>
        </section>

        <Link
          href={`/${language}/about`}
          className="flex items-center gap-2 text-sm font-medium text-sky-200 hover:text-white"
        >
          <Globe2 size={16} />
          Quay lại website khách hàng
        </Link>
      </div>

      {modalStep && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#020617]/70 px-4 backdrop-blur-sm">
          <section className="relative w-full max-w-[384px] rounded-2xl bg-white px-6 py-6 shadow-2xl shadow-blue-950/40">
            {modalStep !== 'reset-success' && (
              <button
                type="button"
                onClick={closeModal}
                aria-label="Đóng"
                title="Đóng"
                className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            )}

            {modalStep === 'forgot-email' && (
              <form className="space-y-5 pt-2" onSubmit={requestForgotOtp}>
                <ModalHeader
                  icon={<KeyRound size={24} />}
                  title="Quên mật khẩu?"
                  subtitle="Nhập email đã đăng ký để nhận mã xác minh khôi phục mật khẩu."
                />
                {error && <Alert tone="error" message={error} />}
                <Field label="Email khôi phục">
                  <input
                    type="email"
                    value={forgotEmail}
                    onChange={(event) => setForgotEmail(event.target.value)}
                    className={inputClass}
                    placeholder="cms@gmail.com"
                    required
                  />
                </Field>
                {showForgotCaptcha && publicPolicy && (
                  <div className="flex justify-center">
                    <TurnstileWidget
                      siteKey={publicPolicy.captchaSiteKey}
                      onVerify={handleForgotCaptchaVerify}
                      onExpire={handleForgotCaptchaExpire}
                      onError={handleForgotCaptchaExpire}
                      resetSignal={forgotCaptchaResetSignal}
                      theme="light"
                    />
                  </div>
                )}
                <PrimaryButton loading={isLoading}>Gửi mã xác minh</PrimaryButton>
              </form>
            )}

            {modalStep === 'mfa-verify' && (
              <form className="space-y-5 pt-2" onSubmit={handleVerifyMfa}>
                <ModalHeader
                  icon={<ShieldCheck size={24} />}
                  title="Xác thực 2 lớp (2FA)"
                  subtitle="Nhập mã 6 chữ số từ ứng dụng Authenticator hoặc mã khôi phục dùng một lần."
                />
                {error && <Alert tone="error" message={error} />}
                <Field label="Mã xác thực 2FA / Mã khôi phục">
                  <input
                    type="text"
                    value={mfaCode}
                    onChange={(event) => setMfaCode(event.target.value)}
                    className={`${inputClass} text-center font-mono tracking-widest`}
                    placeholder="000000 hoặc XXXX-XXXX"
                    autoFocus
                    required
                  />
                </Field>
                <PrimaryButton loading={isLoading}>Xác nhận đăng nhập</PrimaryButton>
              </form>
            )}

            {modalStep === 'mfa-setup' && mfaSetupData && (
              <form className="space-y-4 pt-2" onSubmit={handleConfirmMfaSetup}>
                <ModalHeader
                  icon={<ShieldCheck size={24} />}
                  title="Bắt buộc bật 2FA"
                  subtitle="Vai trò của bạn đã hết hạn ân hạn. Hãy thêm khóa sau vào ứng dụng Authenticator."
                />
                {error && <Alert tone="error" message={error} />}
                <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
                  <code className="block break-all font-mono text-xs font-bold tracking-wider text-slate-900">
                    {mfaSetupData.secret}
                  </code>
                  <a
                    href={mfaSetupData.otpauthUri}
                    className="inline-block text-xs font-semibold text-blue-600 hover:underline"
                  >
                    Mở ứng dụng Authenticator
                  </a>
                </div>
                <Field label="Nhập mã 6 chữ số để hoàn tất">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={mfaCode}
                    onChange={(event) =>
                      setMfaCode(event.target.value.replace(/\D/g, '').slice(0, 6))
                    }
                    className={`${inputClass} text-center font-mono tracking-[0.2em]`}
                    placeholder="000000"
                    required
                  />
                </Field>
                <PrimaryButton loading={isLoading}>Kích hoạt và đăng nhập</PrimaryButton>
              </form>
            )}

            {modalStep === 'mfa-recovery-codes' && (
              <div className="space-y-4 pt-2">
                <ModalHeader
                  icon={<ShieldCheck size={24} />}
                  title="Lưu mã khôi phục 2FA"
                  subtitle="Các mã này chỉ hiển thị một lần. Hãy sao chép và lưu ở nơi an toàn trước khi tiếp tục."
                />
                <div className="grid grid-cols-2 gap-2">
                  {mfaRecoveryCodes.map((code) => (
                    <code
                      key={code}
                      className="rounded border border-emerald-200 bg-emerald-50 px-2 py-1.5 text-center font-mono text-xs font-semibold text-slate-900"
                    >
                      {code}
                    </code>
                  ))}
                </div>
                <PrimaryButton
                  loading={false}
                  onClick={() => {
                    if (pendingLoginResponse) {
                      finishAuthenticatedLogin(pendingLoginResponse);
                    }
                  }}
                >
                  Tôi đã lưu, vào hệ thống
                </PrimaryButton>
              </div>
            )}

            {modalStep === 'forgot-otp' && (
              <div className="space-y-5 pt-2">
                <ModalHeader
                  icon={<ShieldCheck size={24} />}
                  title="Nhập mã xác minh"
                  subtitle="Mã xác minh khôi phục đã gửi tới:"
                  email={forgotEmail}
                />
                {error && <Alert tone="error" message={error} />}
                <OtpInput
                  value={otp}
                  refs={otpRefs}
                  onChange={updateOtp}
                  onKeyDown={handleOtpKeyDown}
                  onPaste={handleOtpPaste}
                />
                <PrimaryButton loading={isLoading} onClick={verifyOtp}>
                  Xác minh mã
                </PrimaryButton>
                {showForgotCaptcha && countdown <= 0 && publicPolicy && (
                  <div className="flex justify-center">
                    <TurnstileWidget
                      siteKey={publicPolicy.captchaSiteKey}
                      onVerify={handleForgotCaptchaVerify}
                      onExpire={handleForgotCaptchaExpire}
                      onError={handleForgotCaptchaExpire}
                      resetSignal={forgotCaptchaResetSignal}
                      theme="light"
                    />
                  </div>
                )}
                <button
                  type="button"
                  onClick={resendOtp}
                  disabled={
                    countdown > 0 || isLoading || (showForgotCaptcha && !forgotCaptchaToken)
                  }
                  className="mx-auto block text-sm font-medium text-slate-400 disabled:cursor-not-allowed enabled:text-blue-600 enabled:hover:text-blue-700"
                >
                  {countdown > 0 ? `Gửi lại mã xác nhận sau ${countdown}s` : 'Gửi lại mã xác nhận'}
                </button>
              </div>
            )}

            {modalStep === 'reset-password' && (
              <form className="space-y-5 pt-2" onSubmit={resetForgotPassword}>
                <ModalHeader
                  icon={<KeyRound size={24} />}
                  title="Đặt lại mật khẩu"
                  subtitle={`Tạo mật khẩu mới cho tài khoản ${forgotEmail}`}
                />
                {error && <Alert tone="error" message={error} />}
                <Field label="Mật khẩu mới">
                  <PasswordInput
                    value={newPassword}
                    onChange={setNewPassword}
                    placeholder="Nhập mật khẩu mới"
                    visible={showNewPassword}
                    onToggle={() => setShowNewPassword((value) => !value)}
                  />
                </Field>
                <Field label="Xác nhận mật khẩu mới">
                  <input
                    type="password"
                    value={confirmNewPassword}
                    onChange={(event) => setConfirmNewPassword(event.target.value)}
                    className={inputClass}
                    placeholder="Nhập lại mật khẩu mới"
                    required
                  />
                </Field>
                <PrimaryButton loading={isLoading}>Lưu mật khẩu mới</PrimaryButton>
              </form>
            )}

            {modalStep === 'reset-success' && (
              <div className="space-y-5 py-3 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                  <CheckCircle2 size={30} />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-slate-950">Thành công!</h2>
                  <p className="mt-2 text-sm leading-5 text-slate-500">
                    Mật khẩu của bạn đã được cập nhật thành công. Vui lòng sử dụng mật khẩu mới để
                    đăng nhập.
                  </p>
                </div>
                <PrimaryButton
                  loading={false}
                  onClick={() => {
                    setLoginId(forgotEmail);
                    closeModal();
                    setNotice('Bạn có thể đăng nhập bằng mật khẩu mới.');
                  }}
                >
                  Quay lại đăng nhập
                </PrimaryButton>
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
}

function isAdminRoleName(roleName?: string | null) {
  const normalizedRoleName = roleName?.trim().toUpperCase();
  return normalizedRoleName === 'ADMIN' || normalizedRoleName === 'SUPER_ADMIN';
}

function BrandHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-xl bg-blue-600 text-3xl font-bold text-white shadow-lg shadow-blue-600/30">
        C
      </div>
      <h1 className="mt-5 text-2xl font-bold text-slate-950">{title}</h1>
      <p className="mt-2 text-sm text-slate-500">{subtitle}</p>
    </div>
  );
}

function ModalHeader({
  icon,
  title,
  subtitle,
  email,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  email?: string;
}) {
  return (
    <div className="text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 text-blue-600">
        {icon}
      </div>
      <h2 className="mt-4 text-2xl font-bold text-slate-950">{title}</h2>
      <p className="mt-2 text-sm leading-5 text-slate-500">{subtitle}</p>
      {email && (
        <span className="mt-2 inline-flex max-w-full items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">
          <Mail size={13} />
          <span className="truncate">{email}</span>
        </span>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span>
      {children}
    </label>
  );
}

function PasswordInput({
  value,
  onChange,
  placeholder,
  visible,
  onToggle,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  visible: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="relative">
      <input
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`${inputClass} pr-12`}
        placeholder={placeholder}
        required
      />
      <button
        type="button"
        onClick={onToggle}
        aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
        title={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
      >
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

function PrimaryButton({
  children,
  loading,
  onClick,
}: {
  children: React.ReactNode;
  loading: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type={onClick ? 'button' : 'submit'}
      onClick={onClick}
      disabled={loading}
      className="flex h-12 w-full items-center justify-center rounded-lg bg-blue-600 px-4 text-base font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-400"
    >
      {loading ? 'Đang xử lý...' : children}
    </button>
  );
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

function OtpInput({
  value,
  refs,
  onChange,
  onKeyDown,
  onPaste,
}: {
  value: string[];
  refs: React.MutableRefObject<Array<HTMLInputElement | null>>;
  onChange: (index: number, value: string) => void;
  onKeyDown: (index: number, event: KeyboardEvent<HTMLInputElement>) => void;
  onPaste: (value: string) => void;
}) {
  return (
    <div className="grid grid-cols-6 gap-3">
      {value.map((digit, index) => (
        <input
          key={index}
          ref={(element) => {
            refs.current[index] = element;
          }}
          value={digit}
          onChange={(event) => onChange(index, event.target.value)}
          onKeyDown={(event) => onKeyDown(index, event)}
          onPaste={(event) => {
            event.preventDefault();
            onPaste(event.clipboardData.getData('text'));
          }}
          inputMode="numeric"
          maxLength={1}
          className="h-12 w-full rounded-xl border border-slate-300 text-center text-xl font-bold text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
        />
      ))}
    </div>
  );
}

const inputClass =
  'h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-base text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100';
