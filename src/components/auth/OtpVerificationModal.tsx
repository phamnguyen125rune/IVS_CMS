'use client';

import {
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Check, Mail, ShieldCheck, X } from 'lucide-react';

const EMPTY_OTP = ['', '', '', '', '', ''];

export interface OtpCodeInputProps {
  value: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
  autoFocus?: boolean;
}

export function OtpCodeInput({
  value,
  onChange,
  disabled = false,
  autoFocus = true,
}: OtpCodeInputProps) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (autoFocus) {
      const timer = window.setTimeout(() => refs.current[0]?.focus(), 80);
      return () => window.clearTimeout(timer);
    }
  }, [autoFocus]);

  const handleChange = (index: number, raw: string) => {
    const digit = raw.replace(/\D/g, '').slice(-1);
    const next = [...value];
    next[index] = digit;
    onChange(next);
    if (digit && index < EMPTY_OTP.length - 1) {
      refs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace' && !value[index] && index > 0) {
      refs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, 6).split('');
    if (digits.length === 0) return;
    const next = EMPTY_OTP.map((_, idx) => digits[idx] || '');
    onChange(next);
    refs.current[Math.min(digits.length, 5)]?.focus();
  };

  return (
    <div className="grid grid-cols-6 gap-2.5 sm:gap-3">
      {value.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            refs.current[index] = el;
          }}
          value={digit}
          disabled={disabled}
          onChange={(event) => handleChange(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onPaste={(event) => {
            event.preventDefault();
            handlePaste(event.clipboardData.getData('text'));
          }}
          inputMode="numeric"
          maxLength={1}
          aria-label={`Chữ số OTP thứ ${index + 1}`}
          className="h-12 w-full rounded-xl border border-slate-300 bg-white text-center text-xl font-bold text-slate-900 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-100 disabled:bg-slate-50"
        />
      ))}
    </div>
  );
}

export interface OtpVerificationModalProps {
  open: boolean;
  title?: string;
  subtitle?: string;
  email?: string;
  submitLabel?: string;
  resendLabel?: string;
  initialCountdown?: number;
  loading?: boolean;
  error?: string | null;
  notice?: string | null;
  resendDisabled?: boolean;
  extraContent?: ReactNode;
  onClose: () => void;
  onVerify: (code: string) => void | Promise<void>;
  onResend?: () => void | Promise<void>;
}

/**
 * Modal xác thực mã OTP 6 chữ số dùng chung cho:
 * - Đăng nhập Admin (2FA Email OTP)
 * - Đăng nhập / Đăng ký Khách hàng (Email OTP)
 * - Xác thực đổi Email trong Profile
 */
export default function OtpVerificationModal({
  open,
  title = 'Nhập mã xác thực',
  subtitle = 'Chúng tôi đã gửi mã 6 chữ số về email của bạn.',
  email,
  submitLabel = 'Xác nhận',
  resendLabel = 'Gửi lại mã qua Email',
  initialCountdown = 60,
  loading = false,
  error = null,
  notice = null,
  resendDisabled = false,
  extraContent,
  onClose,
  onVerify,
  onResend,
}: OtpVerificationModalProps) {
  const [digits, setDigits] = useState<string[]>(EMPTY_OTP);
  const [countdown, setCountdown] = useState(initialCountdown);
  const [localError, setLocalError] = useState<string | null>(null);

  const otpValue = useMemo(() => digits.join(''), [digits]);

  useEffect(() => {
    if (!open) return;
    setDigits(EMPTY_OTP);
    setCountdown(initialCountdown);
    setLocalError(null);
  }, [open, initialCountdown]);

  useEffect(() => {
    if (!open || countdown <= 0) return;
    const timer = window.setTimeout(() => setCountdown((v) => v - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [open, countdown]);

  if (!open) return null;

  const displayError = error || localError;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setLocalError(null);
    if (otpValue.length !== 6) {
      setLocalError('Vui lòng nhập đủ 6 chữ số OTP.');
      return;
    }
    await onVerify(otpValue);
  };

  const handleResendClick = async () => {
    if (!onResend || countdown > 0 || loading || resendDisabled) return;
    setLocalError(null);
    await onResend();
    setCountdown(initialCountdown);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#020617]/70 px-4 backdrop-blur-sm">
      <section className="relative w-full max-w-[400px] rounded-2xl bg-white px-6 py-6 text-slate-900 shadow-2xl shadow-blue-950/40">
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          title="Đóng"
          className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <X size={20} />
        </button>

        <form className="space-y-5 pt-2" onSubmit={handleSubmit}>
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 text-blue-600">
              <ShieldCheck size={24} />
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

          {displayError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
              {displayError}
            </div>
          )}
          {notice && (
            <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
              <Check size={16} className="mt-0.5 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          <OtpCodeInput value={digits} onChange={setDigits} disabled={loading} />

          <button
            type="submit"
            disabled={loading || otpValue.length !== 6}
            className="flex h-12 w-full items-center justify-center rounded-xl bg-blue-600 px-4 text-base font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-400"
          >
            {loading ? 'Đang xử lý...' : submitLabel}
          </button>

          {extraContent}

          {onResend && (
            <button
              type="button"
              disabled={countdown > 0 || loading || resendDisabled}
              onClick={handleResendClick}
              className="mx-auto block text-sm font-medium text-blue-600 transition hover:text-blue-700 hover:underline disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline"
            >
              {countdown > 0 ? `Gửi lại mã sau ${countdown}s` : resendLabel}
            </button>
          )}
        </form>
      </section>
    </div>
  );
}
