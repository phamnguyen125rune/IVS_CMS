'use client';

import { type FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound, Mail, ShieldCheck, X } from 'lucide-react';
import TurnstileWidget from '@/components/shared/TurnstileWidget';
import type { PublicSecurityPolicy } from '@/types/security.type';
import { OtpCodeInput } from './OtpVerificationModal';

type Step = 'email' | 'otp' | 'reset' | 'success';

interface ResetVerifyResponse {
  email: string;
  resetToken: string;
}

export interface ForgotPasswordModalProps {
  open: boolean;
  initialEmail?: string;
  publicPolicy?: PublicSecurityPolicy | null;
  onClose: () => void;
  onSuccess?: (email: string) => void;
}

const EMPTY_OTP = ['', '', '', '', '', ''];

/**
 * Modal Quên mật khẩu dùng chung cho cả trang đăng nhập Admin và Khách hàng.
 */
export default function ForgotPasswordModal({
  open,
  initialEmail = '',
  publicPolicy = null,
  onClose,
  onSuccess,
}: ForgotPasswordModalProps) {
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState<string[]>(EMPTY_OTP);
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaResetSignal, setCaptchaResetSignal] = useState(0);

  const otpValue = useMemo(() => otp.join(''), [otp]);
  const showCaptcha = Boolean(
    publicPolicy?.captchaEnabled &&
    publicPolicy.captchaSiteKey &&
    publicPolicy.captchaForgotPassword
  );

  const handleCaptchaVerify = useCallback((token: string) => setCaptchaToken(token), []);
  const handleCaptchaExpire = useCallback(() => setCaptchaToken(''), []);

  useEffect(() => {
    if (!open) return;
    setStep('email');
    setEmail(initialEmail);
    setOtp(EMPTY_OTP);
    setResetToken('');
    setNewPassword('');
    setConfirmPassword('');
    setShowNewPassword(false);
    setCountdown(0);
    setError(null);
    setCaptchaToken('');
    setCaptchaResetSignal((v) => v + 1);
  }, [open, initialEmail]);

  useEffect(() => {
    if (!open || countdown <= 0) return;
    const timer = window.setTimeout(() => setCountdown((v) => v - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [open, countdown]);

  if (!open) return null;

  const requestOtp = async (event?: FormEvent) => {
    event?.preventDefault();
    setError(null);
    if (showCaptcha && !captchaToken) {
      setError('Vui lòng hoàn thành xác minh CAPTCHA.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          ...(showCaptcha ? { captchaToken } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || 'Không gửi được mã xác minh.');
      }
      setCaptchaToken('');
      setCaptchaResetSignal((v) => v + 1);
      setOtp(EMPTY_OTP);
      setCountdown(60);
      setStep('otp');
    } catch (err) {
      setCaptchaToken('');
      setCaptchaResetSignal((v) => v + 1);
      setError(err instanceof Error ? err.message : 'Không gửi được mã xác minh.');
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (otpValue.length !== 6) {
      setError('Vui lòng nhập đủ 6 chữ số OTP.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), otp: otpValue }),
      });
      const data = (await res.json().catch(() => ({}))) as Partial<ResetVerifyResponse> & {
        message?: string;
      };
      if (!res.ok || !data.resetToken) {
        throw new Error(data?.message || 'Mã OTP không hợp lệ.');
      }
      setResetToken(data.resetToken);
      setStep('reset');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Mã OTP không hợp lệ.');
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (newPassword !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password/reset', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          resetToken,
          newPassword,
          confirmPassword,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || 'Không đặt lại được mật khẩu.');
      }
      setStep('success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không đặt lại được mật khẩu.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#020617]/70 px-4 backdrop-blur-sm">
      <section className="relative w-full max-w-[400px] rounded-2xl bg-white px-6 py-6 text-slate-900 shadow-2xl shadow-blue-950/40">
        {step !== 'success' && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            title="Đóng"
            className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={20} />
          </button>
        )}

        {step === 'email' && (
          <form className="space-y-5 pt-2" onSubmit={requestOtp}>
            <Header
              icon={<KeyRound size={24} />}
              title="Quên mật khẩu?"
              subtitle="Nhập email đã đăng ký để nhận mã xác minh khôi phục mật khẩu."
            />
            {error && <ErrorBox message={error} />}
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">
                Email khôi phục
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                required
                className={inputClass}
              />
            </label>
            {showCaptcha && publicPolicy && (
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
            <SubmitBtn loading={loading}>Gửi mã xác minh</SubmitBtn>
          </form>
        )}

        {step === 'otp' && (
          <form className="space-y-5 pt-2" onSubmit={verifyOtp}>
            <Header
              icon={<ShieldCheck size={24} />}
              title="Nhập mã xác minh"
              subtitle="Mã xác minh khôi phục đã gửi tới:"
              email={email}
            />
            {error && <ErrorBox message={error} />}
            <OtpCodeInput value={otp} onChange={setOtp} disabled={loading} />
            <SubmitBtn loading={loading} disabled={otpValue.length !== 6}>
              Xác minh mã
            </SubmitBtn>
            {showCaptcha && countdown <= 0 && publicPolicy && (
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
            <button
              type="button"
              onClick={() => requestOtp()}
              disabled={countdown > 0 || loading || (showCaptcha && !captchaToken)}
              className="mx-auto block text-sm font-medium text-blue-600 transition hover:text-blue-700 disabled:cursor-not-allowed disabled:text-slate-400"
            >
              {countdown > 0 ? `Gửi lại mã xác nhận sau ${countdown}s` : 'Gửi lại mã xác nhận'}
            </button>
          </form>
        )}

        {step === 'reset' && (
          <form className="space-y-5 pt-2" onSubmit={resetPassword}>
            <Header
              icon={<KeyRound size={24} />}
              title="Đặt lại mật khẩu"
              subtitle={`Tạo mật khẩu mới cho tài khoản ${email}`}
            />
            {error && <ErrorBox message={error} />}
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Mật khẩu mới</span>
              <div className="relative">
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Nhập mật khẩu mới"
                  required
                  className={`${inputClass} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((v) => !v)}
                  aria-label={showNewPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">
                Xác nhận mật khẩu mới
              </span>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu mới"
                required
                className={inputClass}
              />
            </label>
            <SubmitBtn loading={loading}>Lưu mật khẩu mới</SubmitBtn>
          </form>
        )}

        {step === 'success' && (
          <div className="space-y-5 py-3 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 size={30} />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-slate-950">Thành công!</h2>
              <p className="mt-2 text-sm leading-5 text-slate-500">
                Mật khẩu của bạn đã được cập nhật thành công. Vui lòng sử dụng mật khẩu mới để đăng
                nhập.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onSuccess?.(email);
                onClose();
              }}
              className="flex h-12 w-full items-center justify-center rounded-xl bg-blue-600 px-4 text-base font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700"
            >
              Quay lại đăng nhập
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

function Header({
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
        <span className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
          <Mail size={13} />
          <span className="truncate">{email}</span>
        </span>
      )}
    </div>
  );
}

function ErrorBox({ message }: { message: string }) {
  return (
    <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
      {message}
    </div>
  );
}

function SubmitBtn({
  children,
  loading,
  disabled = false,
}: {
  children: React.ReactNode;
  loading: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="submit"
      disabled={loading || disabled}
      className="flex h-12 w-full items-center justify-center rounded-xl bg-blue-600 px-4 text-base font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-400"
    >
      {loading ? 'Đang xử lý...' : children}
    </button>
  );
}

const inputClass =
  'h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-base text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-blue-600 focus:ring-4 focus:ring-blue-100';
