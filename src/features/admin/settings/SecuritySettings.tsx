'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Globe,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Save,
  Server,
} from 'lucide-react';

import { useToast } from '@/components/ui';
import { securityService } from '@/services/security.service';
import type { SecuritySettings } from '@/types/security.type';

const inputClass =
  'w-full rounded-xl border px-3.5 py-2 text-sm outline-none transition-colors bg-[var(--surface)] text-[var(--text)] border-[var(--border)] placeholder:text-[var(--text-placeholder)] focus:border-[var(--primary)]';

export default function SecuritySettings() {
  const toast = useToast();
  const [settings, setSettings] = useState<SecuritySettings | null>(null);
  const [durationsText, setDurationsText] = useState('1, 5, 15, 30, 60');
  const [domainsText, setDomainsText] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await securityService.getSettings();
      setSettings(data);
      setDurationsText((data.lockout.durationsMinutes || []).join(', '));
      setDomainsText((data.oauth.allowedDomains || []).join(', '));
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
      setSettings(updated);
      setDurationsText((updated.lockout.durationsMinutes || []).join(', '));
      setDomainsText((updated.oauth.allowedDomains || []).join(', '));
      toast.success('Đã lưu cấu hình bảo mật.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Không thể lưu cấu hình bảo mật.');
    } finally {
      setSaving(false);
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

  const isDbReady = settings.storageMode === 'database' && settings.envStatus.dbStorageReady;
  const selectableRoles = settings.availableOAuthRoles?.length
    ? settings.availableOAuthRoles.includes(settings.oauth.defaultRoleName)
      ? settings.availableOAuthRoles
      : [settings.oauth.defaultRoleName, ...settings.availableOAuthRoles]
    : [settings.oauth.defaultRoleName];
  const envItems = [
    { label: 'CSDL bảo mật động', ok: settings.envStatus.dbStorageReady },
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
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-semibold" style={{ color: 'var(--text)' }}>
            Quản lý Bảo mật
          </h2>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Các tùy chọn bên dưới áp dụng trực tiếp vào luồng xác thực. Khóa bí mật giữ trong biến
            môi trường (.env).
          </p>
        </div>

        <button
          type="button"
          onClick={handleSaveSettings}
          disabled={saving || !isDbReady}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
          style={{
            background: 'var(--primary)',
            color: 'var(--primary-foreground)',
          }}
        >
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          {saving ? 'Đang lưu...' : 'Lưu cài đặt bảo mật'}
        </button>
      </div>

      {!isDbReady && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-700 dark:text-amber-300">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle size={15} />
            Đang chạy chế độ đọc mặc định từ cấu hình (chưa có bảng CSDL)
          </div>
          <p className="mt-1">
            Chạy file <code>CMS/migrations/001_security_settings.sql</code> trên CSDL để bật lưu
            thay đổi từ giao diện.
          </p>
        </div>
      )}

      <Section
        icon={Server}
        title="Trạng thái cấu hình môi trường"
        description="Chỉ hiển thị trạng thái đã/chưa thiết lập, không trả khóa bí mật ra giao diện."
      >
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {envItems.map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs"
              style={{
                background: 'var(--surface-secondary)',
                borderColor: 'var(--border)',
              }}
            >
              <span style={{ color: 'var(--text)' }}>{item.label}</span>
              <span
                className={`inline-flex items-center gap-1 font-semibold ${
                  item.ok
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {item.ok ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} />}
                {item.statusText ?? (item.ok ? 'Sẵn sàng' : 'Chưa bật')}
              </span>
            </div>
          ))}
        </div>
      </Section>

      <Section
        icon={KeyRound}
        title="Chính sách mật khẩu"
        description="Áp dụng cho đổi mật khẩu, quên mật khẩu và đăng ký tài khoản. Đăng nhập luôn phân biệt chữ hoa/thường."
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
      </Section>

      <Section
        icon={Lock}
        title="Chống dò mật khẩu & khóa tạm tài khoản"
        description="Tự động khóa tạm thời khi nhập sai mật khẩu liên tiếp."
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="flex items-end">
            <div className="w-full">
              <ToggleRow
                label="Bật khóa tạm tài khoản"
                checked={settings.lockout.enabled}
                onChange={(checked) => updateSection('lockout', { enabled: checked })}
              />
            </div>
          </div>
          <Field label="Số lần sai tối đa (3 - 20)">
            <input
              type="number"
              min={3}
              max={20}
              value={settings.lockout.maxAttempts}
              onChange={(e) => updateSection('lockout', { maxAttempts: Number(e.target.value) })}
              className={inputClass}
            />
          </Field>
          <Field label="Mức khóa lũy tiến (phút, cách nhau bởi dấu phẩy)">
            <input
              type="text"
              value={durationsText}
              onChange={(e) => setDurationsText(e.target.value)}
              placeholder="1, 5, 15, 30, 60"
              className={inputClass}
            />
          </Field>
        </div>
      </Section>

      <Section
        icon={Clock}
        title="Phiên đăng nhập & Token"
        description="Thời hạn token phía máy chủ. Lưu ý: cookie trình duyệt phía Next.js hiện giữ tối đa 1 ngày khi đăng nhập."
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
            checked={settings.oauth.autoProvisionUser}
            onChange={(checked) => updateSection('oauth', { autoProvisionUser: checked })}
          />
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Vai trò mặc định cho tài khoản Google mới">
            <select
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
              value={domainsText}
              onChange={(e) => setDomainsText(e.target.value)}
              placeholder="company.com, partner.vn"
              className={inputClass}
            />
          </Field>
        </div>
      </Section>

      <Section
        icon={Mail}
        title="OTP qua email"
        description="Áp dụng cho luồng quên mật khẩu và xác thực OTP."
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Thời hạn OTP (phút, 2 - 15)">
            <input
              type="number"
              min={2}
              max={15}
              value={settings.otp.validityMinutes}
              onChange={(e) => updateSection('otp', { validityMinutes: Number(e.target.value) })}
              className={inputClass}
            />
          </Field>
          <Field label="Chờ gửi lại (giây, 30 - 300)">
            <input
              type="number"
              min={30}
              max={300}
              value={settings.otp.resendDelaySeconds}
              onChange={(e) => updateSection('otp', { resendDelaySeconds: Number(e.target.value) })}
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

      <div
        className="rounded-xl border border-dashed px-4 py-3 text-xs"
        style={{
          borderColor: 'var(--border)',
          color: 'var(--text-secondary)',
        }}
      >
        Giai đoạn 2 sẽ bổ sung: xác thực 2 lớp (TOTP) bật/tắt theo từng vai trò, Cloudflare
        Turnstile tùy chọn theo từng biểu mẫu, và giới hạn dung lượng upload động.
      </div>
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
        className="flex items-start gap-3 border-b px-6 py-4"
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
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div
      className="flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5"
      style={{
        background: 'var(--surface-secondary)',
        borderColor: 'var(--border)',
      }}
    >
      <span className="text-xs font-medium" style={{ color: 'var(--text)' }}>
        {label}
      </span>
      <label className="relative inline-flex cursor-pointer items-center">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="sr-only peer"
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
