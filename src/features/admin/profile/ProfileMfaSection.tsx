'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  KeyRound,
  Loader2,
  RefreshCw,
  ShieldCheck,
  ShieldOff,
} from 'lucide-react';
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
  const [disableCode, setDisableCode] = useState('');
  const [regenCode, setRegenCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await securityService.getMfaStatus();
      setStatus(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không tải được trạng thái 2FA');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`Đã sao chép ${label}`);
    } catch {
      toast.error('Không thể sao chép vào bộ nhớ tạm');
    }
  };

  const handleDownloadRecoveryCodes = (codes: string[]) => {
    const content = [
      'MÃ KHÔI PHỤC XÁC THỰC 2 LỚP (2FA)',
      'Mỗi mã chỉ sử dụng được một lần. Hãy cất giữ ở nơi an toàn.',
      '',
      ...codes,
      '',
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = '2fa-recovery-codes.txt';
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Đã tải xuống file mã khôi phục');
  };

  const formatSecretGroups = (secret: string) => secret.replace(/(.{4})/g, '$1 ').trim();

  const handleBeginSetup = async () => {
    setWorking(true);
    setErrorMsg(null);
    setRecoveryCodes([]);
    try {
      const data = await securityService.setupMfa();
      setSetupData(data);
      setVerifyCode('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể khởi tạo 2FA');
    } finally {
      setWorking(false);
    }
  };

  const handleConfirmSetup = async (event: FormEvent) => {
    event.preventDefault();
    setWorking(true);
    setErrorMsg(null);
    try {
      const res = await securityService.verifySetupMfa(verifyCode.trim());
      setSetupData(null);
      setVerifyCode('');
      setRecoveryCodes(res.recoveryCodes || []);
      toast.success('Đã bật xác thực 2 lớp (2FA)');
      await loadStatus();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Mã xác thực không hợp lệ');
    } finally {
      setWorking(false);
    }
  };

  const handleDisable = async (event: FormEvent) => {
    event.preventDefault();
    setWorking(true);
    setErrorMsg(null);
    try {
      await securityService.disableMfa(disableCode.trim());
      setDisableCode('');
      setRecoveryCodes([]);
      toast.success('Đã tắt xác thực 2 lớp (2FA)');
      await loadStatus();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể tắt 2FA');
    } finally {
      setWorking(false);
    }
  };

  const handleRegenerateCodes = async (event: FormEvent) => {
    event.preventDefault();
    setWorking(true);
    setErrorMsg(null);
    try {
      const res = await securityService.regenerateRecoveryCodes(regenCode.trim());
      setRegenCode('');
      setRecoveryCodes(res.recoveryCodes || []);
      toast.success('Đã tạo bộ mã khôi phục mới');
      await loadStatus();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể tạo mã khôi phục mới');
    } finally {
      setWorking(false);
    }
  };

  return (
    <section className="rounded-lg border border-border bg-surface p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-light text-primary-text">
            <ShieldCheck size={18} />
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-text">
              Xác thực 2 lớp (2FA / TOTP)
            </h2>
            <p className="text-xs text-text-secondary">
              Dùng ứng dụng Google Authenticator, Microsoft Authenticator hoặc Authy.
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
          Đang tải trạng thái 2FA...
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
              <span>
                Máy chủ chưa cấu hình <code>TOTP_ENCRYPTION_KEY</code> trong <code>.env</code> nên
                chưa thể thiết lập 2FA.
              </span>
            </div>
          )}

          {status && !status.enabled && status.graceDeadline && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-800">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              <span>
                Vai trò của bạn yêu cầu bật 2FA. Hạn ân hạn:{' '}
                <strong>{new Date(status.graceDeadline).toLocaleString('vi-VN')}</strong>.
              </span>
            </div>
          )}

          {status && !status.enabled && !setupData && status.totpKeyConfigured && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface-secondary p-4">
              <div className="text-xs text-text-secondary">
                {status.globalEnabled
                  ? 'Hệ thống đã sẵn sàng cho 2FA. Nhấn nút bên cạnh để tạo khóa thiết lập riêng.'
                  : '2FA toàn cục đang tạm tắt trên hệ thống, nhưng bạn vẫn có thể thiết lập trước.'}
              </div>
              <button
                type="button"
                onClick={handleBeginSetup}
                disabled={working}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition hover:bg-primary-hover disabled:opacity-60"
              >
                {working ? <Loader2 size={14} className="animate-spin" /> : <KeyRound size={14} />}
                Thiết lập 2FA
              </button>
            </div>
          )}

          {setupData && (
            <form
              onSubmit={handleConfirmSetup}
              className="space-y-4 rounded-lg border border-border bg-surface-secondary p-4"
            >
              <div className="space-y-2 text-xs text-text-secondary">
                <p className="font-semibold text-text">
                  Bước 1: Thêm khóa thủ công hoặc mở liên kết trong ứng dụng Authenticator
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <code className="rounded border border-border bg-surface px-2.5 py-1.5 font-mono text-xs font-semibold tracking-wider text-text">
                    {formatSecretGroups(setupData.secret)}
                  </code>
                  <button
                    type="button"
                    onClick={() => void handleCopy(setupData.secret, 'khóa thiết lập')}
                    className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-text hover:bg-surface-secondary"
                  >
                    <Copy size={13} />
                    Sao chép khóa
                  </button>
                  <a
                    href={setupData.otpauthUri}
                    className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-primary hover:underline"
                  >
                    Mở ứng dụng 2FA
                  </a>
                </div>
                <p>
                  Khóa được hiển thị trực tiếp trên trình duyệt và không gửi qua dịch vụ tạo mã QR
                  bên ngoài.
                </p>
              </div>

              <div className="max-w-xs space-y-2">
                <label className="block text-xs font-semibold text-text">
                  Bước 2: Nhập mã 6 chữ số để xác nhận
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={verifyCode}
                  onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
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
                  Xác nhận và bật 2FA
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

          {recoveryCodes.length > 0 && (
            <div className="space-y-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/30">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  Mã khôi phục 2FA (chỉ hiển thị một lần, hãy lưu ở nơi an toàn)
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopy(recoveryCodes.join('\n'), 'bộ mã khôi phục')}
                    className="inline-flex items-center gap-1 rounded border border-emerald-300 bg-white px-2.5 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                  >
                    <Copy size={12} />
                    Sao chép tất cả
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadRecoveryCodes(recoveryCodes)}
                    className="inline-flex items-center gap-1 rounded border border-emerald-300 bg-white px-2.5 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                  >
                    <Download size={12} />
                    Tải file .txt
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {recoveryCodes.map((code) => (
                  <code
                    key={code}
                    className="rounded border border-emerald-200 bg-white px-2 py-1 text-center font-mono text-xs font-semibold text-slate-900"
                  >
                    {code}
                  </code>
                ))}
              </div>
            </div>
          )}

          {status?.enabled && (
            <div className="grid gap-4 md:grid-cols-2">
              {status.recoveryCodesEnabled && (
                <form
                  onSubmit={handleRegenerateCodes}
                  className="space-y-3 rounded-lg border border-border bg-surface-secondary p-4"
                >
                  <div className="text-xs">
                    <p className="font-semibold text-text">Mã khôi phục dùng một lần</p>
                    <p className="mt-0.5 text-text-secondary">
                      Còn lại: <strong>{status.remainingRecoveryCodes}</strong> mã chưa sử dụng.
                    </p>
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={regenCode}
                    onChange={(e) => setRegenCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="Nhập mã TOTP 6 số"
                    required
                    className={inputClass}
                  />
                  <button
                    type="submit"
                    disabled={working || regenCode.length !== 6}
                    className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-text hover:bg-surface-secondary disabled:opacity-60"
                  >
                    <RefreshCw size={13} />
                    Tạo lại bộ mã khôi phục
                  </button>
                </form>
              )}

              <form
                onSubmit={handleDisable}
                className="space-y-3 rounded-lg border border-border bg-surface-secondary p-4"
              >
                <div className="text-xs">
                  <p className="font-semibold text-text">Tắt xác thực 2 lớp</p>
                  <p className="mt-0.5 text-text-secondary">
                    {status.roleMfaMode === 'REQUIRED' && status.globalEnabled
                      ? 'Vai trò hiện tại bắt buộc bật 2FA nên không thể tắt.'
                      : 'Nhập mã TOTP 6 số hoặc mã khôi phục để tắt.'}
                  </p>
                </div>
                <input
                  type="text"
                  value={disableCode}
                  onChange={(e) => setDisableCode(e.target.value)}
                  placeholder="Mã TOTP hoặc XXXX-XXXX"
                  disabled={status.roleMfaMode === 'REQUIRED' && status.globalEnabled}
                  required
                  className={`${inputClass} disabled:opacity-60`}
                />
                <button
                  type="submit"
                  disabled={
                    working ||
                    !disableCode.trim() ||
                    (status.roleMfaMode === 'REQUIRED' && status.globalEnabled)
                  }
                  className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  <ShieldOff size={13} />
                  Tắt 2FA
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
