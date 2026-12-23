'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Globe,
  KeyRound,
  LayoutGrid,
  Loader2,
  Lock,
  Mail,
  RotateCcw,
  Save,
  Server,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';

import { ConfirmDialog, useToast } from '@/components/ui';
import { securityService } from '@/services/security.service';
import type {
  CaptchaLoginMode,
  MfaMode,
  RoleSecurityPolicy,
  SecuritySettings,
} from '@/types/security.type';

type SecuritySubTab = 'overview' | 'auth' | 'mfa' | 'sessions' | 'spam';

const SUB_TABS: Array<{
  key: SecuritySubTab;
  label: string;
  icon: React.ComponentType<{ size?: number }>;
}> = [
  { key: 'overview', label: 'Tổng quan', icon: LayoutGrid },
  { key: 'auth', label: 'Mật khẩu & Đăng nhập', icon: KeyRound },
  { key: 'mfa', label: 'Xác thực 2 lớp (2FA)', icon: ShieldCheck },
  { key: 'sessions', label: 'Phiên & Token', icon: Clock },
  { key: 'spam', label: 'OTP & CAPTCHA', icon: Mail },
];

const inputClass =
  'w-full rounded-xl border px-3.5 py-2 text-sm outline-none transition-colors bg-[var(--surface)] text-[var(--text)] border-[var(--border)] placeholder:text-[var(--text-placeholder)] focus:border-[var(--primary)] disabled:cursor-not-allowed disabled:opacity-55';

function serializeDraft(
  settings: SecuritySettings | null,
  durationsText: string,
  domainsText: string
): string {
  if (!settings) return '';
  return JSON.stringify({
    password: settings.password,
    lockout: settings.lockout,
    session: settings.session,
    oauth: settings.oauth,
    otp: settings.otp,
    captcha: settings.captcha,
    mfa: settings.mfa,
    durationsText,
    domainsText,
  });
}

export default function SecuritySettings() {
  const toast = useToast();
  const [activeSubTab, setActiveSubTab] = useState<SecuritySubTab>('overview');
  const [settings, setSettings] = useState<SecuritySettings | null>(null);
  const [savedSettings, setSavedSettings] = useState<SecuritySettings | null>(null);
  const [rolePolicies, setRolePolicies] = useState<RoleSecurityPolicy[]>([]);
  const [savedRolePolicies, setSavedRolePolicies] = useState<RoleSecurityPolicy[]>([]);
  const [savingRoleId, setSavingRoleId] = useState<number | null>(null);
  const [confirmRevokeAll, setConfirmRevokeAll] = useState(false);
  const [revokingAll, setRevokingAll] = useState(false);
  const [durationsText, setDurationsText] = useState('1, 5, 15, 30, 60');
  const [savedDurationsText, setSavedDurationsText] = useState('1, 5, 15, 30, 60');
  const [domainsText, setDomainsText] = useState('');
  const [savedDomainsText, setSavedDomainsText] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [data, roles] = await Promise.all([
        securityService.getSettings(),
        securityService.getRolePolicies().catch(() => [] as RoleSecurityPolicy[]),
      ]);
      const nextDurations = (data.lockout.durationsMinutes || []).join(', ');
      const nextDomains = (data.oauth.allowedDomains || []).join(', ');
      setSettings(data);
      setSavedSettings(data);
      setRolePolicies(roles);
      setSavedRolePolicies(roles);
      setDurationsText(nextDurations);
      setSavedDurationsText(nextDurations);
      setDomainsText(nextDomains);
      setSavedDomainsText(nextDomains);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Không thể tải cấu hình bảo mật.';
      setErrorMsg(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const isDirty = useMemo(() => {
    return (
      serializeDraft(settings, durationsText, domainsText) !==
      serializeDraft(savedSettings, savedDurationsText, savedDomainsText)
    );
  }, [settings, durationsText, domainsText, savedSettings, savedDurationsText, savedDomainsText]);

  const updateSection = <K extends keyof SecuritySettings>(
    section: K,
    patch: Partial<SecuritySettings[K]>
  ) => {
    setSettings((prev) => {
      if (!prev) return prev;
      const current = prev[section];
      if (typeof current !== 'object' || current === null || Array.isArray(current)) return prev;
      return {
        ...prev,
        [section]: { ...current, ...patch },
      };
    });
  };

  const handleResetDraft = () => {
    if (!savedSettings) return;
    setSettings(savedSettings);
    setDurationsText(savedDurationsText);
    setDomainsText(savedDomainsText);
  };

  const handleSaveSettings = async () => {
    if (!settings) return;
    const parsedDurations = durationsText
      .split(',')
      .map((item) => Number(item.trim()))
      .filter((num) => Number.isFinite(num) && num > 0);
    const parsedDomains = domainsText
      .split(',')
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean);

    if (parsedDurations.length === 0) {
      toast.error('Cần ít nhất 1 mức thời gian khóa hợp lệ (vd: 1, 5, 15, 30, 60).');
      return;
    }

    setSaving(true);
    try {
      const payload: SecuritySettings = {
        ...settings,
        lockout: {
          ...settings.lockout,
          durationsMinutes: parsedDurations,
        },
        oauth: {
          ...settings.oauth,
          allowedDomains: parsedDomains,
        },
      };
      const updated = await securityService.updateSettings(payload);
      const nextDurations = (updated.lockout.durationsMinutes || []).join(', ');
      const nextDomains = (updated.oauth.allowedDomains || []).join(', ');
      setSettings(updated);
      setSavedSettings(updated);
      setDurationsText(nextDurations);
      setSavedDurationsText(nextDurations);
      setDomainsText(nextDomains);
      setSavedDomainsText(nextDomains);
      toast.success('Đã lưu cấu hình bảo mật.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Không thể lưu cấu hình bảo mật.');
    } finally {
      setSaving(false);
    }
  };

  const updateRoleDraft = (
    roleId: number,
    patch: Partial<Pick<RoleSecurityPolicy, 'mfaMode' | 'maxSessions'>>
  ) => {
    setRolePolicies((prev) =>
      prev.map((role) => (role.roleId === roleId ? { ...role, ...patch } : role))
    );
  };

  const isRoleDirty = (role: RoleSecurityPolicy): boolean => {
    const original = savedRolePolicies.find((item) => item.roleId === role.roleId);
    if (!original) return false;
    return original.mfaMode !== role.mfaMode || original.maxSessions !== role.maxSessions;
  };

  const handleSaveRolePolicy = async (role: RoleSecurityPolicy) => {
    setSavingRoleId(role.roleId);
    try {
      const updated = await securityService.updateRolePolicy(role.roleId, {
        mfaMode: role.mfaMode,
        maxSessions: role.maxSessions,
      });
      setRolePolicies((prev) => prev.map((item) => (item.roleId === role.roleId ? updated : item)));
      setSavedRolePolicies((prev) =>
        prev.map((item) => (item.roleId === role.roleId ? updated : item))
      );
      toast.success(`Đã lưu chính sách bảo mật cho vai trò ${role.roleName}.`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Không thể lưu chính sách theo vai trò.'
      );
    } finally {
      setSavingRoleId(null);
    }
  };

  const handleRevokeAllSessions = async () => {
    setRevokingAll(true);
    try {
      const res = await securityService.revokeAllSessions();
      toast.success(`Đã thu hồi ${res.revokedCount} phiên đăng nhập khác.`);
      setConfirmRevokeAll(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Không thể thu hồi phiên đăng nhập.');
    } finally {
      setRevokingAll(false);
    }
  };

  if (loading) {
    return (
      <div
        className="flex items-center gap-2 rounded-2xl border p-6 text-sm"
        style={{
          background: 'var(--surface)',
          borderColor: 'var(--border)',
          color: 'var(--text-secondary)',
        }}
      >
        <Loader2 size={16} className="animate-spin" />
        Đang tải cấu hình bảo mật...
      </div>
    );
  }

  if (errorMsg || !settings) {
    return (
      <div
        className="rounded-2xl border p-6 text-sm"
        style={{
          background: 'var(--surface)',
          borderColor: 'var(--border)',
          color: 'var(--text)',
        }}
      >
        <div className="flex items-center gap-2 font-semibold text-amber-600 dark:text-amber-400">
          <AlertTriangle size={16} />
          Không thể tải trang Quản lý Bảo mật
        </div>
        <p className="mt-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
          {errorMsg || 'Vui lòng kiểm tra quyền security:VIEW hoặc trạng thái backend.'}
        </p>
      </div>
    );
  }

  const selectableRoles = settings.availableOAuthRoles?.length
    ? settings.availableOAuthRoles.includes(settings.oauth.defaultRoleName)
      ? settings.availableOAuthRoles
      : [settings.oauth.defaultRoleName, ...settings.availableOAuthRoles]
    : [settings.oauth.defaultRoleName];

  const envItems = [
    { label: 'JWT Secret', ok: settings.envStatus.jwtSecretConfigured },
    { label: 'Cookie HTTPS (Secure)', ok: settings.envStatus.refreshCookieSecure },
    {
      label: 'Swagger UI',
      ok: !settings.envStatus.openApiEnabled,
      statusText: settings.envStatus.openApiEnabled ? 'Đang mở' : 'Đã ẩn',
    },
    { label: 'SMTP Email OTP', ok: settings.envStatus.mailConfigured },
    { label: 'Google OAuth2', ok: settings.envStatus.googleOAuthConfigured },
    { label: 'Cloudinary', ok: settings.envStatus.cloudinaryConfigured },
    { label: 'Cloudflare Turnstile Secret', ok: settings.envStatus.turnstileSecretConfigured },
    { label: 'TOTP Encryption Key (2FA)', ok: settings.envStatus.totpEncryptionKeyConfigured },
  ];
  const readyEnvCount = envItems.filter((item) => item.ok).length;

  const passwordSummaryParts = [`tối thiểu ${settings.password.minLength} ký tự`];
  if (settings.password.requireUppercase) passwordSummaryParts.push('chữ hoa');
  if (settings.password.requireLowercase) passwordSummaryParts.push('chữ thường');
  if (settings.password.minDigits > 0)
    passwordSummaryParts.push(`ít nhất ${settings.password.minDigits} chữ số`);
  if (settings.password.requireSpecialChar) passwordSummaryParts.push('ký tự đặc biệt');

  const quickStatusCards: Array<{
    tab: SecuritySubTab;
    title: string;
    enabled: boolean;
    detail: string;
    icon: React.ComponentType<{ size?: number }>;
  }> = [
    {
      tab: 'auth',
      title: 'Khóa dò mật khẩu',
      enabled: settings.lockout.enabled,
      detail: settings.lockout.enabled
        ? `Khóa sau ${settings.lockout.maxAttempts} lần nhập sai`
        : 'Đang tắt',
      icon: Lock,
    },
    {
      tab: 'mfa',
      title: 'Xác thực 2 lớp (2FA)',
      enabled: settings.mfa.enabled,
      detail: settings.mfa.enabled
        ? `${rolePolicies.filter((r) => r.mfaMode !== 'OFF').length} vai trò đang áp dụng`
        : 'Đang tắt (không ép buộc)',
      icon: ShieldCheck,
    },
    {
      tab: 'sessions',
      title: 'Xoay vòng Token',
      enabled: settings.session.refreshRotationEnabled,
      detail: `Access ${settings.session.accessTokenMinutes} phút · đệm đa tab ${settings.session.refreshGraceSeconds}s`,
      icon: Clock,
    },
    {
      tab: 'spam',
      title: 'Cloudflare Turnstile',
      enabled: settings.captcha.enabled,
      detail: settings.captcha.enabled
        ? `Chế độ đăng nhập: ${settings.captcha.loginMode}`
        : 'Đang tắt (không hiện CAPTCHA)',
      icon: Mail,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-semibold" style={{ color: 'var(--text)' }}>
            Quản lý Bảo mật
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isDirty && (
            <button
              type="button"
              onClick={handleResetDraft}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition hover:opacity-80 disabled:opacity-50"
              style={{
                borderColor: 'var(--border)',
                background: 'var(--surface)',
                color: 'var(--text)',
              }}
            >
              <RotateCcw size={14} />
              Hoàn tác
            </button>
          )}
          <button
            type="button"
            onClick={handleSaveSettings}
            disabled={saving || !isDirty}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
            style={{
              background: 'var(--primary)',
              color: 'var(--primary-foreground)',
            }}
          >
            {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
            {saving ? 'Đang lưu...' : isDirty ? 'Lưu thay đổi' : 'Đã đồng bộ'}
          </button>
        </div>
      </div>

      {/* Category sub-tabs */}
      <div
        className="flex gap-1.5 overflow-x-auto rounded-2xl border p-1.5"
        style={{
          background: 'var(--surface-secondary)',
          borderColor: 'var(--border)',
        }}
      >
        {SUB_TABS.map((tab) => {
          const active = activeSubTab === tab.key;
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveSubTab(tab.key)}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all"
              style={{
                background: active ? 'var(--surface)' : 'transparent',
                color: active ? 'var(--primary-text)' : 'var(--text-secondary)',
                boxShadow: active ? '0 1px 2px rgba(0,0,0,0.06)' : undefined,
              }}
            >
              <Icon size={15} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* OVERVIEW */}
      {activeSubTab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {quickStatusCards.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.title}
                  type="button"
                  onClick={() => setActiveSubTab(card.tab)}
                  className="flex flex-col items-start rounded-2xl border p-4 text-left transition hover:border-[var(--primary)]"
                  style={{
                    background: 'var(--surface)',
                    borderColor: 'var(--border)',
                  }}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <div
                      className="flex h-8 w-8 items-center justify-center rounded-lg"
                      style={{
                        background: 'var(--primary-light)',
                        color: 'var(--primary-text)',
                      }}
                    >
                      <Icon size={16} />
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        card.enabled
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {card.enabled ? 'Đang bật' : 'Đang tắt'}
                    </span>
                  </div>
                  <p className="mt-3 text-sm font-semibold" style={{ color: 'var(--text)' }}>
                    {card.title}
                  </p>
                  <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {card.detail}
                  </p>
                </button>
              );
            })}
          </div>

          <Section
            icon={Server}
            title={`Trạng thái môi trường (.env) — ${readyEnvCount}/${envItems.length} sẵn sàng`}
            description="Chỉ hiển thị trạng thái đã/chưa thiết lập. Khóa bí mật không bao giờ được lưu trong CSDL hay trả ra giao diện."
          >
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {envItems.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs"
                  style={{
                    background: 'var(--surface-secondary)',
                    borderColor: 'var(--border)',
                  }}
                >
                  <span className="truncate" style={{ color: 'var(--text)' }}>
                    {item.label}
                  </span>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 font-semibold ${
                      item.ok
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {item.ok ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} />}
                    {item.statusText ?? (item.ok ? 'Sẵn sàng' : 'Chưa đặt')}
                  </span>
                </div>
              ))}
            </div>
          </Section>
        </div>
      )}

      {/* AUTH: PASSWORD + LOCKOUT + OAUTH */}
      {activeSubTab === 'auth' && (
        <div className="space-y-5">
          <Section
            icon={KeyRound}
            title="Chính sách mật khẩu"
            description="Áp dụng khi đổi mật khẩu, quên mật khẩu và tạo tài khoản mới."
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field label="Độ dài tối thiểu (6 - 64)">
                <input
                  type="number"
                  min={6}
                  max={64}
                  value={settings.password.minLength}
                  onChange={(e) => updateSection('password', { minLength: Number(e.target.value) })}
                  className={inputClass}
                />
              </Field>
              <Field label="Độ dài tối đa (<= 256)">
                <input
                  type="number"
                  min={settings.password.minLength}
                  max={256}
                  value={settings.password.maxLength}
                  onChange={(e) => updateSection('password', { maxLength: Number(e.target.value) })}
                  className={inputClass}
                />
              </Field>
              <Field label="Số chữ số tối thiểu">
                <input
                  type="number"
                  min={0}
                  max={settings.password.minLength}
                  value={settings.password.minDigits}
                  onChange={(e) => {
                    const value = Number(e.target.value);
                    updateSection('password', { minDigits: value, requireDigit: value > 0 });
                  }}
                  className={inputClass}
                />
              </Field>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <ToggleRow
                label="Yêu cầu chữ hoa"
                checked={settings.password.requireUppercase}
                onChange={(checked) => updateSection('password', { requireUppercase: checked })}
              />
              <ToggleRow
                label="Yêu cầu chữ thường"
                checked={settings.password.requireLowercase}
                onChange={(checked) => updateSection('password', { requireLowercase: checked })}
              />
              <ToggleRow
                label="Yêu cầu ký tự đặc biệt"
                checked={settings.password.requireSpecialChar}
                onChange={(checked) => updateSection('password', { requireSpecialChar: checked })}
              />
            </div>

            <div
              className="mt-4 rounded-xl border px-3.5 py-2.5 text-xs"
              style={{
                background: 'var(--surface-secondary)',
                borderColor: 'var(--border)',
                color: 'var(--text-secondary)',
              }}
            >
              Xem trước quy tắc: <strong style={{ color: 'var(--text)' }}>Mật khẩu cần </strong>
              {passwordSummaryParts.join(', ')}.
            </div>
          </Section>

          <Section
            icon={Lock}
            title="Chống dò mật khẩu & khóa tạm tài khoản"
            description="Tự động khóa tạm thời khi nhập sai mật khẩu liên tiếp."
          >
            <ToggleRow
              label="Bật khóa tạm tài khoản"
              description="Tắt nếu muốn không bao giờ khóa tài khoản khi nhập sai mật khẩu."
              checked={settings.lockout.enabled}
              onChange={(checked) => updateSection('lockout', { enabled: checked })}
            />
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Số lần sai tối đa (3 - 20)">
                <input
                  type="number"
                  min={3}
                  max={20}
                  disabled={!settings.lockout.enabled}
                  value={settings.lockout.maxAttempts}
                  onChange={(e) =>
                    updateSection('lockout', { maxAttempts: Number(e.target.value) })
                  }
                  className={inputClass}
                />
              </Field>
              <Field label="Mức khóa lũy tiến (phút, cách nhau bởi dấu phẩy)">
                <input
                  type="text"
                  disabled={!settings.lockout.enabled}
                  value={durationsText}
                  onChange={(e) => setDurationsText(e.target.value)}
                  placeholder="1, 5, 15, 30, 60"
                  className={inputClass}
                />
              </Field>
            </div>
          </Section>

          <Section
            icon={Globe}
            title="Đăng nhập Google OAuth2"
            description="Kiểm soát đăng nhập Google, tự tạo tài khoản mới và giới hạn tên miền email."
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <ToggleRow
                label="Cho phép đăng nhập Google"
                checked={settings.oauth.googleEnabled}
                onChange={(checked) => updateSection('oauth', { googleEnabled: checked })}
              />
              <ToggleRow
                label="Tự tạo tài khoản mới qua Google"
                disabled={!settings.oauth.googleEnabled}
                checked={settings.oauth.autoProvisionUser}
                onChange={(checked) => updateSection('oauth', { autoProvisionUser: checked })}
              />
            </div>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Vai trò mặc định cho tài khoản Google mới">
                <select
                  disabled={!settings.oauth.googleEnabled}
                  value={settings.oauth.defaultRoleName}
                  onChange={(e) => updateSection('oauth', { defaultRoleName: e.target.value })}
                  className={inputClass}
                >
                  {selectableRoles.map((roleName) => (
                    <option key={roleName} value={roleName}>
                      {roleName}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Giới hạn tên miền email (để trống = mọi domain)">
                <input
                  type="text"
                  disabled={!settings.oauth.googleEnabled}
                  value={domainsText}
                  onChange={(e) => setDomainsText(e.target.value)}
                  placeholder="company.com, partner.vn"
                  className={inputClass}
                />
              </Field>
            </div>
          </Section>
        </div>
      )}

      {/* MFA */}
      {activeSubTab === 'mfa' && (
        <div className="space-y-5">
          <Section
            icon={ShieldCheck}
            title="Cài đặt chung xác thực 2 lớp (2FA / TOTP)"
            description="Mặc định tắt để tránh gây phiền. Khóa mã hóa TOTP_ENCRYPTION_KEY đặt trong biến môi trường .env."
          >
            {!settings.envStatus.totpEncryptionKeyConfigured && (
              <div className="mb-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
                <AlertTriangle size={14} className="shrink-0" />
                <span>
                  Chưa cấu hình <code>TOTP_ENCRYPTION_KEY</code> trong <code>.env</code>. Công tắc
                  bật 2FA sẽ được mở ngay khi khai báo khóa mã hóa và khởi động lại máy chủ.
                </span>
              </div>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <ToggleRow
                label="Bật xác thực 2 lớp toàn cục"
                description="Khi tắt, hệ thống bỏ qua bước hỏi mã 2FA khi đăng nhập."
                disabled={!settings.envStatus.totpEncryptionKeyConfigured && !settings.mfa.enabled}
                checked={settings.mfa.enabled}
                onChange={(checked) => updateSection('mfa', { enabled: checked })}
              />
              <ToggleRow
                label="Cho phép mã khôi phục dùng một lần"
                description="Giúp người dùng đăng nhập dự phòng nếu mất điện thoại."
                disabled={!settings.mfa.enabled}
                checked={settings.mfa.recoveryCodesEnabled}
                onChange={(checked) => updateSection('mfa', { recoveryCodesEnabled: checked })}
              />
            </div>
            <div className="mt-4 grid max-w-xl grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Thời gian ân hạn khi vai trò bắt buộc (0 - 30 ngày)">
                <input
                  type="number"
                  min={0}
                  max={30}
                  disabled={!settings.mfa.enabled}
                  value={settings.mfa.gracePeriodDays}
                  onChange={(e) =>
                    updateSection('mfa', { gracePeriodDays: Number(e.target.value) })
                  }
                  className={inputClass}
                />
              </Field>
              <Field label="Số lần nhập sai mã tối đa mỗi phiên (3 - 10)">
                <input
                  type="number"
                  min={3}
                  max={10}
                  disabled={!settings.mfa.enabled}
                  value={settings.mfa.maxChallengeAttempts}
                  onChange={(e) =>
                    updateSection('mfa', { maxChallengeAttempts: Number(e.target.value) })
                  }
                  className={inputClass}
                />
              </Field>
            </div>
          </Section>

          <Section
            icon={Users}
            title="Chính sách 2FA & giới hạn phiên theo vai trò"
            description="Lưu riêng từng dòng vai trò. Vai trò quản trị cần ít nhất 1 tài khoản đã bật 2FA trước khi đặt Bắt buộc."
          >
            {rolePolicies.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Chưa có dữ liệu vai trò hoặc chưa chạy script SQL tạo bảng{' '}
                <code>role_security_policies</code>.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-xs">
                  <thead>
                    <tr className="border-b" style={{ borderColor: 'var(--border)' }}>
                      <th className="py-2 pr-3 font-semibold">Vai trò</th>
                      <th className="py-2 pr-3 font-semibold">Đã bật 2FA</th>
                      <th className="py-2 pr-3 font-semibold">Chế độ 2FA</th>
                      <th className="py-2 pr-3 font-semibold">Số phiên tối đa (0 = không GH)</th>
                      <th className="py-2 text-right font-semibold">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{ borderColor: 'var(--border)' }}>
                    {rolePolicies.map((role) => {
                      const dirty = isRoleDirty(role);
                      return (
                        <tr key={role.roleId}>
                          <td className="py-2.5 pr-3">
                            <span className="font-semibold" style={{ color: 'var(--text)' }}>
                              {role.roleName}
                            </span>
                            {role.isProtected && (
                              <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                                Bảo vệ
                              </span>
                            )}
                            {dirty && (
                              <span className="ml-2 rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
                                Chưa lưu
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 pr-3" style={{ color: 'var(--text-secondary)' }}>
                            {role.mfaEnabledUsers} / {role.totalUsers}
                          </td>
                          <td className="py-2.5 pr-3">
                            <select
                              value={role.mfaMode}
                              onChange={(e) =>
                                updateRoleDraft(role.roleId, { mfaMode: e.target.value as MfaMode })
                              }
                              className={inputClass}
                            >
                              <option value="OFF">Tắt</option>
                              <option value="OPTIONAL">Tự chọn</option>
                              <option value="REQUIRED">Bắt buộc</option>
                            </select>
                          </td>
                          <td className="py-2.5 pr-3">
                            <input
                              type="number"
                              min={0}
                              max={20}
                              value={role.maxSessions}
                              onChange={(e) =>
                                updateRoleDraft(role.roleId, {
                                  maxSessions: Number(e.target.value),
                                })
                              }
                              className={inputClass}
                            />
                          </td>
                          <td className="py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => void handleSaveRolePolicy(role)}
                              disabled={savingRoleId === role.roleId || !dirty}
                              className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-semibold transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
                              style={{
                                background: dirty ? 'var(--primary)' : 'var(--surface-secondary)',
                                color: dirty ? 'var(--primary-foreground)' : 'var(--text)',
                                border: dirty ? 'none' : '1px solid var(--border)',
                              }}
                            >
                              {savingRoleId === role.roleId ? (
                                <Loader2 size={13} className="animate-spin" />
                              ) : (
                                <Save size={13} />
                              )}
                              Lưu
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Section>
        </div>
      )}

      {/* SESSIONS */}
      {activeSubTab === 'sessions' && (
        <div className="space-y-5">
          <Section
            icon={Clock}
            title="Phiên đăng nhập & Token"
            description="Điều chỉnh thời hạn đăng nhập, chế độ đa thiết bị, xoay vòng token và khoảng đệm chống đăng xuất nhầm khi mở nhiều tab."
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field label="Access Token (phút, 5 - 1440)">
                <input
                  type="number"
                  min={5}
                  max={1440}
                  value={settings.session.accessTokenMinutes}
                  onChange={(e) =>
                    updateSection('session', { accessTokenMinutes: Number(e.target.value) })
                  }
                  className={inputClass}
                />
              </Field>
              <Field label="Refresh Token (ngày, 1 - 30)">
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={settings.session.refreshTokenDays}
                  onChange={(e) =>
                    updateSection('session', { refreshTokenDays: Number(e.target.value) })
                  }
                  className={inputClass}
                />
              </Field>
              <Field label="Khoảng đệm đa tab (giây, 0 - 60)">
                <input
                  type="number"
                  min={0}
                  max={60}
                  disabled={!settings.session.refreshRotationEnabled}
                  value={settings.session.refreshGraceSeconds}
                  onChange={(e) =>
                    updateSection('session', { refreshGraceSeconds: Number(e.target.value) })
                  }
                  className={inputClass}
                />
              </Field>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <ToggleRow
                label="Cho phép đa thiết bị"
                description="Tắt nếu chỉ muốn mỗi tài khoản 1 phiên."
                checked={settings.session.multiDeviceEnabled}
                onChange={(checked) => updateSection('session', { multiDeviceEnabled: checked })}
              />
              <ToggleRow
                label="Xoay vòng Refresh Token"
                description="Đổi token mới sau mỗi lần làm mới phiên."
                checked={settings.session.refreshRotationEnabled}
                onChange={(checked) =>
                  updateSection('session', { refreshRotationEnabled: checked })
                }
              />
              <ToggleRow
                label="Phát hiện dùng lại token"
                description="Thu hồi cả chuỗi phiên nếu token cũ bị gửi lại."
                disabled={!settings.session.refreshRotationEnabled}
                checked={settings.session.reuseDetectionEnabled}
                onChange={(checked) => updateSection('session', { reuseDetectionEnabled: checked })}
              />
            </div>
          </Section>

          <section className="overflow-hidden rounded-2xl border border-red-200 bg-red-50/40 dark:border-red-900/50 dark:bg-red-950/20">
            <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-300">
                  <ShieldAlert size={18} />
                </div>
                <div>
                  <h3 className="font-display text-sm font-semibold text-red-900 dark:text-red-200">
                    Thu hồi toàn bộ phiên khẩn cấp
                  </h3>
                  <p className="mt-0.5 text-xs text-red-700/80 dark:text-red-300/80">
                    Đăng xuất tất cả người dùng khác trên hệ thống (giữ lại thiết bị hiện tại của
                    bạn).
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConfirmRevokeAll(true)}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-red-700"
              >
                <ShieldAlert size={14} />
                Thu hồi tất cả phiên khác
              </button>
            </div>
          </section>
        </div>
      )}

      {/* SPAM: OTP + CAPTCHA */}
      {activeSubTab === 'spam' && (
        <div className="space-y-5">
          <Section
            icon={Mail}
            title="OTP qua email"
            description="Áp dụng cho luồng quên mật khẩu và xác thực qua email."
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Thời hạn OTP (phút, 2 - 15)">
                <input
                  type="number"
                  min={2}
                  max={15}
                  value={settings.otp.validityMinutes}
                  onChange={(e) =>
                    updateSection('otp', { validityMinutes: Number(e.target.value) })
                  }
                  className={inputClass}
                />
              </Field>
              <Field label="Chờ gửi lại (giây, 30 - 300)">
                <input
                  type="number"
                  min={30}
                  max={300}
                  value={settings.otp.resendDelaySeconds}
                  onChange={(e) =>
                    updateSection('otp', { resendDelaySeconds: Number(e.target.value) })
                  }
                  className={inputClass}
                />
              </Field>
              <Field label="Số lần sai tối đa (3 - 10)">
                <input
                  type="number"
                  min={3}
                  max={10}
                  value={settings.otp.maxAttempts}
                  onChange={(e) => updateSection('otp', { maxAttempts: Number(e.target.value) })}
                  className={inputClass}
                />
              </Field>
              <Field label="Hiệu lực token đặt lại MK (phút, 5 - 30)">
                <input
                  type="number"
                  min={5}
                  max={30}
                  value={settings.otp.resetTokenValidityMinutes}
                  onChange={(e) =>
                    updateSection('otp', { resetTokenValidityMinutes: Number(e.target.value) })
                  }
                  className={inputClass}
                />
              </Field>
            </div>
          </Section>

          <Section
            icon={ShieldCheck}
            title="CAPTCHA (Cloudflare Turnstile)"
            description="Mặc định tắt. Khóa bí mật (CLOUDFLARE_TURNSTILE_SECRET_KEY) đặt trong .env; chỉ Site Key công khai lưu tại đây."
          >
            {!settings.envStatus.turnstileSecretConfigured && (
              <div className="mb-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
                <AlertTriangle size={14} className="shrink-0" />
                <span>
                  Chưa cấu hình <code>CLOUDFLARE_TURNSTILE_SECRET_KEY</code> trong <code>.env</code>
                  . Công tắc bật Turnstile sẽ được mở khi khai báo khóa bí mật và khởi động lại máy
                  chủ.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <ToggleRow
                label="Bật Cloudflare Turnstile"
                disabled={
                  !settings.envStatus.turnstileSecretConfigured && !settings.captcha.enabled
                }
                checked={settings.captcha.enabled}
                onChange={(checked) => updateSection('captcha', { enabled: checked })}
              />
              <ToggleRow
                label="Áp dụng cho Quên mật khẩu"
                disabled={!settings.captcha.enabled}
                checked={settings.captcha.forgotPassword}
                onChange={(checked) => updateSection('captcha', { forgotPassword: checked })}
              />
              <ToggleRow
                label="Áp dụng cho Form liên hệ"
                disabled={!settings.captcha.enabled}
                checked={settings.captcha.contactForm}
                onChange={(checked) => updateSection('captcha', { contactForm: checked })}
              />
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field label="Site Key (công khai)">
                <input
                  type="text"
                  disabled={
                    !settings.captcha.enabled && !settings.envStatus.turnstileSecretConfigured
                  }
                  value={settings.captcha.siteKey}
                  onChange={(e) => updateSection('captcha', { siteKey: e.target.value })}
                  placeholder="0x4AAAAAAA... hoặc 1x00000000000000000000AA (test)"
                  className={inputClass}
                />
              </Field>
              <Field label="Chế độ khi đăng nhập">
                <select
                  disabled={!settings.captcha.enabled}
                  value={settings.captcha.loginMode}
                  onChange={(e) =>
                    updateSection('captcha', { loginMode: e.target.value as CaptchaLoginMode })
                  }
                  className={inputClass}
                >
                  <option value="OFF">Tắt ở đăng nhập</option>
                  <option value="AFTER_FAILS">Hiện sau số lần nhập sai</option>
                  <option value="ALWAYS">Luôn bắt buộc</option>
                </select>
              </Field>
              <Field label="Ngưỡng sai để hiện (1 - 10)">
                <input
                  type="number"
                  min={1}
                  max={10}
                  disabled={
                    !settings.captcha.enabled || settings.captcha.loginMode !== 'AFTER_FAILS'
                  }
                  value={settings.captcha.loginFailThreshold}
                  onChange={(e) =>
                    updateSection('captcha', { loginFailThreshold: Number(e.target.value) })
                  }
                  className={inputClass}
                />
              </Field>
            </div>
          </Section>
        </div>
      )}

      {/* Sticky unsaved changes bar */}
      {isDirty && (
        <div
          className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 shadow-lg"
          style={{
            background: 'var(--surface)',
            borderColor: 'var(--primary)',
          }}
        >
          <span
            className="flex items-center gap-2 text-xs font-medium"
            style={{ color: 'var(--text)' }}
          >
            <AlertTriangle size={14} className="text-amber-500" />
            Bạn có thay đổi bảo mật chưa được lưu.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetDraft}
              disabled={saving}
              className="rounded-lg border px-3 py-1.5 text-xs font-medium"
              style={{
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
            >
              Hoàn tác
            </button>
            <button
              type="button"
              onClick={handleSaveSettings}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold disabled:opacity-50"
              style={{
                background: 'var(--primary)',
                color: 'var(--primary-foreground)',
              }}
            >
              {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
              Lưu ngay
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmRevokeAll}
        onClose={() => setConfirmRevokeAll(false)}
        onConfirm={() => void handleRevokeAllSessions()}
        title="Xác nhận thu hồi toàn bộ phiên"
        message="Tất cả người dùng khác sẽ bị buộc đăng xuất khi phiên hiện tại hết hạn làm mới. Chỉ thiết bị hiện tại của bạn được giữ lại."
        confirmText="Thu hồi ngay"
        cancelText="Hủy bỏ"
        danger
        loading={revokingAll}
      />
    </div>
  );
}

function Section({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: React.ComponentType<{ size?: number }>;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className="overflow-hidden rounded-2xl border"
      style={{
        background: 'var(--surface)',
        borderColor: 'var(--border)',
      }}
    >
      <div
        className="flex items-start gap-3 border-b px-5 py-4"
        style={{
          borderColor: 'var(--border)',
          background: 'var(--surface-secondary)',
        }}
      >
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
          style={{
            background: 'var(--primary-light)',
            color: 'var(--primary-text)',
          }}
        >
          <Icon size={18} />
        </div>
        <div>
          <h3 className="font-display text-sm font-semibold" style={{ color: 'var(--text)' }}>
            {title}
          </h3>
          <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
            {description}
          </p>
        </div>
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label
        className="mb-1.5 block text-xs font-medium"
        style={{ color: 'var(--text-secondary)' }}
      >
        {label}
      </label>
      {children}
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  disabled = false,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 ${
        disabled ? 'opacity-60' : ''
      }`}
      style={{
        background: 'var(--surface-secondary)',
        borderColor: 'var(--border)',
      }}
    >
      <div className="min-w-0">
        <div className="text-xs font-medium" style={{ color: 'var(--text)' }}>
          {label}
        </div>
        {description && (
          <div className="mt-0.5 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
            {description}
          </div>
        )}
      </div>
      <label
        className={`relative inline-flex shrink-0 items-center ${
          disabled ? 'cursor-not-allowed' : 'cursor-pointer'
        }`}
      >
        <input
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <div
          className={`h-6 w-11 rounded-full transition-colors after:absolute after:top-[2px] after:left-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all after:content-[''] ${
            checked ? 'after:translate-x-full' : ''
          }`}
          style={{
            background: checked ? 'var(--primary)' : 'var(--border-strong)',
          }}
        />
      </label>
    </div>
  );
}
