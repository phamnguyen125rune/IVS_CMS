'use client';

import Link from 'next/link';
import { type FormEvent, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Eye, EyeOff, UserPlus } from 'lucide-react';
import OtpVerificationModal from './OtpVerificationModal';

export default function CustomerSignUpView() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const language = typeof params?.language === 'string' ? params.language : 'vi';
  const callbackUrl = searchParams.get('callbackUrl') || '';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [otpOpen, setOtpOpen] = useState(false);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpNotice, setOtpNotice] = useState<string | null>(null);

  const loginHref = callbackUrl
    ? `/${language}/dang-nhap?callbackUrl=${encodeURIComponent(callbackUrl)}`
    : `/${language}/dang-nhap`;

  const buildPayload = () => ({
    fullName: fullName.trim(),
    email: email.trim().toLowerCase(),
    password,
    dateOfBirth: dateOfBirth || null,
    phoneNumber: phoneNumber.trim() || null,
  });

  const handleRequestOtp = async (event?: FormEvent) => {
    event?.preventDefault();
    setError(null);
    setOtpError(null);
    setOtpNotice(null);

    if (password !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/customer/register/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildPayload()),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const message = data?.message || 'Không gửi được mã xác thực đăng ký.';
        if (otpOpen) {
          setOtpError(message);
        } else {
          setError(message);
        }
        return;
      }
      if (otpOpen) {
        setOtpNotice('Đã gửi lại mã xác thực tới email của bạn.');
      } else {
        setOtpOpen(true);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Có lỗi kết nối đến máy chủ.';
      if (otpOpen) {
        setOtpError(message);
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (otp: string) => {
    setOtpError(null);
    setOtpNotice(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/customer/register/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp: otp.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setOtpError(data?.message || 'Mã xác thực không hợp lệ hoặc đã hết hạn.');
        return;
      }
      setOtpOpen(false);
      const nextParams = new URLSearchParams();
      if (callbackUrl) nextParams.set('callbackUrl', callbackUrl);
      nextParams.set('registered', '1');
      nextParams.set('email', email.trim().toLowerCase());
      router.push(`/${language}/dang-nhap?${nextParams.toString()}`);
      router.refresh();
    } catch (err) {
      setOtpError(err instanceof Error ? err.message : 'Không thể hoàn tất đăng ký tài khoản.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[75vh] items-center justify-center bg-surface-secondary px-4 py-12">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-surface p-8 shadow-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary-light text-primary-text">
            <UserPlus size={22} />
          </div>
          <h1 className="font-display text-2xl font-bold text-text">Tạo tài khoản khách hàng</h1>
          <p className="mt-1.5 text-sm text-text-secondary">
            Điền thông tin để nhận mã xác thực qua email và kích hoạt tài khoản
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleRequestOtp} className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-text">
              Họ và tên <span className="text-error">*</span>
            </span>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Nguyễn Văn A"
              maxLength={60}
              required
              className={inputClass}
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-text">
              Email <span className="text-error">*</span>
            </span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              maxLength={100}
              required
              className={inputClass}
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-text">
                Mật khẩu <span className="text-error">*</span>
              </span>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-text-muted hover:text-text"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-text">
                Xác nhận mật khẩu <span className="text-error">*</span>
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                required
                className={inputClass}
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-text">
                Ngày sinh <span className="font-normal text-text-muted">(tùy chọn)</span>
              </span>
              <input
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className={inputClass}
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-text">
                Số điện thoại <span className="font-normal text-text-muted">(tùy chọn)</span>
              </span>
              <input
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="0901234567"
                maxLength={15}
                className={inputClass}
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-50"
          >
            <UserPlus size={16} />
            {loading ? 'Đang gửi mã xác thực...' : 'Đăng ký & Nhận mã xác thực'}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-text-secondary">
          Đã có tài khoản?{' '}
          <Link
            href={loginHref}
            className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
          >
            <ArrowLeft size={14} />
            Đăng nhập ngay
          </Link>
        </div>
      </div>

      {/* Shared OTP Verification Modal */}
      <OtpVerificationModal
        open={otpOpen}
        title="Xác thực email đăng ký"
        subtitle="Chúng tôi đã gửi mã 6 chữ số đến:"
        email={email.trim().toLowerCase()}
        submitLabel="Xác nhận tạo tài khoản"
        loading={loading}
        error={otpError}
        notice={otpNotice}
        onClose={() => {
          setOtpOpen(false);
          setOtpError(null);
          setOtpNotice(null);
        }}
        onVerify={handleVerifyOtp}
        onResend={() => handleRequestOtp()}
      />
    </div>
  );
}

const inputClass =
  'w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-text outline-none transition placeholder:text-text-placeholder focus:border-primary';
