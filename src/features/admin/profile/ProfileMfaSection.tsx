'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, Mail, ShieldCheck, ShieldOff } from 'lucide-react';
import { useToast } from '@/components/ui';
import { securityService } from '@/services/security.service';
import type { MfaSetupResponse, MfaStatus } from '@/types/security.type';

const inputClass =
  'h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-text outline-none focus:border-primary';

export default function ProfileMfaSection() {
  const toast = useToast();
  const [status, setStatus] = useState<MfaStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [setupData, setSetupData] = useState<MfaSetupResponse | null>(null);
  const [verifyCode, setVerifyCode] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = window.setTimeout(() => setCountdown((v) => v - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [countdown]);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await securityService.getMfaStatus();
      setStatus(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không tải được trạng thái xác thực 2 lớp');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const handleSendEnableOtp = async () => {
    if (setupData && countdown > 0) return;
    setWorking(true);
    setErrorMsg(null);
    try {
      const data = await securityService.setupMfa();
      setSetupData(data);
      setVerifyCode('');
      setCountdown(60);
      toast.success(`Đã gửi mã 6 số tới ${data.secret}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể gửi mã xác thực qua Email');
    } finally {
      setWorking(false);
    }
  };

  const handleConfirmEnable = async (event: FormEvent) => {
    event.preventDefault();
    setWorking(true);
    setErrorMsg(null);
    try {
      await securityService.verifySetupMfa(verifyCode.trim());
      setSetupData(null);
      setVerifyCode('');
      toast.success('Đã bật xác thực 2 lớp qua Email');
      await loadStatus();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Mã xác thực không hợp lệ');
    } finally {
      setWorking(false);
    }
  };

  const handleDisable = async () => {
    setWorking(true);
    setErrorMsg(null);
    try {
      await securityService.disableMfa('');
      toast.success('Đã tắt xác thực 2 lớp');
      await loadStatus();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể tắt xác thực 2 lớp');
    } finally {
      setWorking(false);
    }
  };

  const roleOff = status?.roleMfaMode === 'OFF';
  const roleRequired = status?.roleMfaMode === 'REQUIRED';
  const roleLocked = roleOff || roleRequired;

  return (
    <section className="rounded-lg border border-border bg-surface p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-light text-primary-text">
            <ShieldCheck size={18} />
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-text">
              Xác thực 2 lớp qua Email
            </h2>
            <p className="text-xs text-text-secondary">
              Khi đăng nhập, hệ thống sẽ gửi mã 6 chữ số về email tài khoản của bạn.
            </p>
          </div>
        </div>

        {status && (
          <span
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
              status.enabled
                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {status.enabled ? <CheckCircle2 size={13} /> : <ShieldOff size={13} />}
            {status.enabled ? 'Đang bật' : 'Chưa bật'}
          </span>
        )}
      </div>

      {loading ? (
        <div className="mt-4 flex items-center gap-2 text-sm text-text-secondary">
          <Loader2 size={15} className="animate-spin" />
          Đang tải...
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {errorMsg && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {errorMsg}
            </div>
          )}

          {status && !status.totpKeyConfigured && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-800">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              <span>Tạm thời chưa thể gửi mã xác thực.</span>
            </div>
          )}

          {status && !status.enabled && status.graceDeadline && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-800">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              <span>
                Vui lòng bật xác thực 2 lớp trước{' '}
                <strong>{new Date(status.graceDeadline).toLocaleString('vi-VN')}</strong>.
              </span>
            </div>
          )}

          {status && roleOff && (
            <div className="flex items-start gap-2 rounded-lg border border-border bg-surface-secondary px-3 py-2.5 text-xs text-text-secondary">
              <ShieldOff size={14} className="mt-0.5 shrink-0" />
              <span>Xác thực 2 lớp hiện không khả dụng.</span>
            </div>
          )}

          {status && !status.enabled && !setupData && !roleLocked && status.totpKeyConfigured && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface-secondary p-4">
              <div className="text-xs text-text-secondary">
                {status.globalEnabled
                  ? 'Nhận mã 6 số qua email mỗi khi đăng nhập.'
                  : 'Chưa kích hoạt cho tài khoản này.'}
              </div>
              <button
                type="button"
                onClick={handleSendEnableOtp}
                disabled={working}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition hover:bg-primary-hover disabled:opacity-60"
              >
                {working ? <Loader2 size={14} className="animate-spin" /> : <Mail size={14} />}
                Bật xác thực 2 lớp
              </button>
            </div>
          )}

          {setupData && (
            <form
              onSubmit={handleConfirmEnable}
              className="space-y-4 rounded-lg border border-border bg-surface-secondary p-4"
            >
              <p className="text-xs text-text-secondary">
                Chúng tôi đã gửi mã 6 chữ số tới{' '}
                <strong className="text-text">{setupData.secret}</strong>. Kiểm tra hộp thư (hoặc
                thư rác) và nhập mã bên dưới.
              </p>

              <div className="max-w-xs space-y-2">
                <label className="block text-xs font-semibold text-text">Mã xác thực 6 số</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={verifyCode}
                  onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  autoFocus
                  required
                  className={`${inputClass} font-mono tracking-[0.2em]`}
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={working || verifyCode.length !== 6}
                  className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition hover:bg-primary-hover disabled:opacity-60"
                >
                  {working && <Loader2 size={14} className="animate-spin" />}
                  Xác nhận
                </button>
                <button
                  type="button"
                  disabled={working || countdown > 0}
                  onClick={handleSendEnableOtp}
                  className="rounded-lg border border-border bg-surface px-4 py-2 text-xs font-medium text-text hover:bg-surface-secondary disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {countdown > 0 ? `Gửi lại mã (${countdown}s)` : 'Gửi lại mã'}
                </button>
                <button
                  type="button"
                  onClick={() => setSetupData(null)}
                  className="rounded-lg border border-border bg-surface px-4 py-2 text-xs font-medium text-text hover:bg-surface-secondary"
                >
                  Hủy
                </button>
              </div>
            </form>
          )}

          {status?.enabled && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface-secondary p-4">
              <div className="text-xs text-text-secondary">
                {roleRequired
                  ? 'Đang bật và không thể tắt.'
                  : status.globalEnabled
                    ? 'Đang bảo vệ bằng mã 6 số qua email.'
                    : 'Đang bật cho tài khoản này.'}
              </div>
              <button
                type="button"
                onClick={handleDisable}
                disabled={working || roleLocked}
                className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {working ? <Loader2 size={13} className="animate-spin" /> : <ShieldOff size={13} />}
                Tắt 2FA
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
