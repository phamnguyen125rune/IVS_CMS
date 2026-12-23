'use client';

import { useEffect, useMemo, useState } from 'react';
import { Check, LayoutGrid, Loader2, RotateCcw, Save, Type } from 'lucide-react';

import { useToast } from '@/components/ui';
import { useAppearance, createAppearanceStyle } from '@/components/theme/ThemeProvider';
import { appearanceService } from '@/services/appearance.service';
import {
  APPEARANCE_FONTS,
  DEFAULT_APPEARANCE,
  type AppearanceFontFamily,
  type AppearanceConfig,
  type AppearanceScope,
  type LayoutPreset,
} from '@/types/appearance.type';

const SCOPES: { value: AppearanceScope; label: string; description: string }[] = [
  { value: 'client', label: 'Trang khách hàng', description: 'Giao diện công khai của website' },
  { value: 'admin', label: 'Trang quản trị', description: 'Giao diện riêng của tài khoản Admin' },
];

const COLORS = ['#2563eb', '#7c3aed', '#16a34a', '#ea580c', '#dc2626', '#0891b2'];
const FONT_KEYS: AppearanceFontFamily[] = ['plusJakarta', 'system', 'serif', 'mono'];

const LAYOUTS: { value: LayoutPreset; label: string; description: string }[] = [
  { value: 'compact', label: 'Gọn', description: 'Ưu tiên nội dung, vùng hiển thị hẹp hơn' },
  { value: 'standard', label: 'Tiêu chuẩn', description: 'Cân bằng giữa nội dung và khoảng trắng' },
  { value: 'wide', label: 'Rộng', description: 'Tận dụng nhiều không gian màn hình' },
];

type ScopeConfigs = Record<AppearanceScope, AppearanceConfig>;
type LoadedScopes = Record<AppearanceScope, boolean>;

const INITIAL_CONFIGS: ScopeConfigs = {
  client: DEFAULT_APPEARANCE,
  admin: DEFAULT_APPEARANCE,
};

export default function AppearanceSettings() {
  const toast = useToast();
  const { setAppearance: applyAdminAppearance } = useAppearance();
  const [scope, setScope] = useState<AppearanceScope>('client');
  const [configs, setConfigs] = useState<ScopeConfigs>(INITIAL_CONFIGS);
  const [loaded, setLoaded] = useState<LoadedScopes>({ client: false, admin: false });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [colorDraft, setColorDraft] = useState(DEFAULT_APPEARANCE.primaryColor);

  useEffect(() => {
    let active = true;
    setLoading(true);

    Promise.allSettled([
      appearanceService.getClientAppearance({ cache: 'no-store' }),
      appearanceService.getAdminAppearance({ cache: 'no-store' }),
    ]).then(([clientResult, adminResult]) => {
      if (!active) return;
      const nextConfigs = { ...INITIAL_CONFIGS };
      const nextLoaded: LoadedScopes = { client: false, admin: false };

      if (clientResult.status === 'fulfilled') {
        nextConfigs.client = clientResult.value;
        nextLoaded.client = true;
      } else {
        console.error('Không thể tải cấu hình giao diện Client:', clientResult.reason);
        toast.error('Không thể tải cấu hình giao diện trang khách hàng.');
      }

      if (adminResult.status === 'fulfilled') {
        nextConfigs.admin = adminResult.value;
        nextLoaded.admin = true;
      } else {
        console.error('Không thể tải cấu hình giao diện Admin:', adminResult.reason);
        toast.error('Không thể tải cấu hình giao diện trang quản trị.');
      }

      setConfigs(nextConfigs);
      setLoaded(nextLoaded);
      setColorDraft(nextConfigs.client.primaryColor);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [toast]);

  const config = configs[scope];
  const previewStyle = useMemo(() => createAppearanceStyle(config), [config]);
  const isColorValid = /^#[0-9a-fA-F]{6}$/.test(colorDraft);

  const updateConfig = (patch: Partial<AppearanceConfig>) => {
    setConfigs((current) => ({
      ...current,
      [scope]: { ...current[scope], ...patch },
    }));
  };

  const selectScope = (nextScope: AppearanceScope) => {
    setScope(nextScope);
    setColorDraft(configs[nextScope].primaryColor);
  };

  const save = async () => {
    if (!loaded[scope]) {
      toast.error('Không thể lưu vì cấu hình hiện tại chưa được tải.');
      return;
    }
    if (!isColorValid) {
      toast.error('Mã màu không hợp lệ. Hãy nhập mã HEX gồm 6 ký tự, ví dụ #2563eb.');
      return;
    }

    setSaving(true);
    try {
      const saved =
        scope === 'client'
          ? await appearanceService.saveClientAppearance(config)
          : await appearanceService.saveAdminAppearance(config);
      setConfigs((current) => ({ ...current, [scope]: saved }));
      if (scope === 'admin') applyAdminAppearance(saved);
      setColorDraft(saved.primaryColor);
      toast.success(
        `Đã lưu giao diện ${scope === 'client' ? 'trang khách hàng' : 'trang quản trị'}.`
      );
    } catch (error) {
      console.error(`Không thể lưu cấu hình giao diện ${scope}:`, error);
      toast.error(
        error instanceof Error
          ? `Lưu giao diện thất bại: ${error.message}`
          : 'Lưu giao diện thất bại. Vui lòng thử lại.'
      );
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    setConfigs((current) => ({ ...current, [scope]: DEFAULT_APPEARANCE }));
    setColorDraft(DEFAULT_APPEARANCE.primaryColor);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-border bg-surface p-5">
        <h2 className="text-base font-semibold text-text">Phạm vi giao diện</h2>
        <p className="mt-1 text-sm text-text-secondary">
          Cấu hình Client dùng chung cho khách truy cập; cấu hình Admin chỉ áp dụng cho tài khoản
          đang đăng nhập.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {SCOPES.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => selectScope(item.value)}
              className={`rounded-xl border p-4 text-left transition-colors ${
                scope === item.value
                  ? 'border-primary bg-primary-light'
                  : 'border-border hover:border-primary'
              }`}
              aria-pressed={scope === item.value}
            >
              <span className="block font-semibold text-text">{item.label}</span>
              <span className="mt-1 block text-sm text-text-secondary">{item.description}</span>
            </button>
          ))}
        </div>
      </section>

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-border bg-surface p-12 text-text-secondary">
          <Loader2 className="mr-2 animate-spin" size={18} />
          Đang tải cấu hình giao diện...
        </div>
      ) : (
        <>
          <section className="rounded-2xl border border-border bg-surface p-5">
            <h2 className="text-base font-semibold text-text">Màu chủ đạo</h2>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-label={`Chọn màu ${color}`}
                  aria-pressed={config.primaryColor.toLowerCase() === color}
                  onClick={() => {
                    updateConfig({ primaryColor: color });
                    setColorDraft(color);
                  }}
                  className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-border"
                  style={{ backgroundColor: color }}
                >
                  {config.primaryColor.toLowerCase() === color && (
                    <Check size={18} className="text-white" />
                  )}
                </button>
              ))}
              <input
                type="color"
                aria-label="Bộ chọn màu chủ đạo"
                value={isColorValid ? colorDraft : config.primaryColor}
                onChange={(event) => {
                  setColorDraft(event.target.value);
                  updateConfig({ primaryColor: event.target.value });
                }}
                className="h-10 w-12 cursor-pointer rounded border border-border bg-transparent p-1"
              />
              <label className="flex items-center gap-2">
                <span className="text-sm text-text-secondary">HEX</span>
                <input
                  type="text"
                  value={colorDraft}
                  maxLength={7}
                  onChange={(event) => {
                    const value = event.target.value;
                    setColorDraft(value);
                    if (/^#[0-9a-fA-F]{6}$/.test(value)) {
                      updateConfig({ primaryColor: value });
                    }
                  }}
                  className="w-28 rounded-lg border border-border bg-surface px-3 py-2 font-mono text-sm text-text"
                  aria-invalid={!isColorValid}
                />
              </label>
            </div>
            {!isColorValid && (
              <p className="mt-2 text-sm text-error">Nhập mã màu HEX hợp lệ, ví dụ #2563eb.</p>
            )}
          </section>

          <section className="rounded-2xl border border-border bg-surface p-5">
            <div className="flex items-center gap-2">
              <Type size={18} />
              <h2 className="text-base font-semibold text-text">Phông chữ</h2>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {FONT_KEYS.map((value) => {
                const font = APPEARANCE_FONTS[value];
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => updateConfig({ fontFamily: value })}
                    className={`rounded-xl border p-4 text-left ${
                      config.fontFamily === value
                        ? 'border-primary bg-primary-light'
                        : 'border-border hover:border-primary'
                    }`}
                    aria-pressed={config.fontFamily === value}
                  >
                    <span className="block font-semibold text-text">{font.label}</span>
                    <span
                      className="mt-1 block text-sm text-text-secondary"
                      style={{ fontFamily: font.stack }}
                    >
                      Tiếng Việt có dấu: ă â đ ê ô ơ ư
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-surface p-5">
            <div className="flex items-center gap-2">
              <LayoutGrid size={18} />
              <h2 className="text-base font-semibold text-text">Bố cục</h2>
            </div>
            <div className="mt-4 grid gap-3 lg:grid-cols-3">
              {LAYOUTS.map((layout) => (
                <button
                  key={layout.value}
                  type="button"
                  onClick={() => updateConfig({ layoutPreset: layout.value })}
                  className={`rounded-xl border p-4 text-left ${
                    config.layoutPreset === layout.value
                      ? 'border-primary bg-primary-light'
                      : 'border-border hover:border-primary'
                  }`}
                  aria-pressed={config.layoutPreset === layout.value}
                >
                  <span className="block font-semibold text-text">{layout.label}</span>
                  <span className="mt-1 block text-sm text-text-secondary">
                    {layout.description}
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section className="overflow-hidden rounded-2xl border border-border">
            <div className="border-b border-border bg-surface px-5 py-4">
              <h2 className="font-semibold text-text">Xem trước</h2>
            </div>
            <div
              className={`appearance-scope p-5 ${
                scope === 'client' ? 'client-appearance' : 'admin-appearance'
              } ${config.themeMode === 'dark' ? 'dark' : ''}`}
              data-appearance-scope={scope}
              data-layout={config.layoutPreset}
              style={previewStyle}
            >
              <div
                className={`mx-auto rounded-xl border border-border bg-surface p-5 shadow-sm ${
                  scope === 'client' ? 'max-w-7xl' : 'max-w-5xl'
                }`}
              >
                <div className="flex items-center justify-between border-b border-border pb-4">
                  <div>
                    <p className="font-semibold text-text">IVS CMS</p>
                    <p className="text-xs text-text-muted">
                      {SCOPES.find((item) => item.value === scope)?.label}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="rounded-lg px-3 py-2 text-sm font-semibold text-primary-foreground"
                    style={{ backgroundColor: config.primaryColor }}
                  >
                    Nút chính
                  </button>
                </div>
                <p className="mt-4 text-sm text-text-secondary">
                  {APPEARANCE_FONTS[config.fontFamily].label} · Bố cục{' '}
                  {LAYOUTS.find((item) => item.value === config.layoutPreset)?.label}
                </p>
              </div>
            </div>
          </section>

          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              onClick={reset}
              disabled={!loaded[scope] || saving}
              className="flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-text-secondary disabled:opacity-50"
            >
              <RotateCcw size={16} />
              Khôi phục mặc định
            </button>
            <button
              type="button"
              onClick={save}
              disabled={!loaded[scope] || saving || !isColorValid}
              className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              {saving ? 'Đang lưu...' : 'Lưu giao diện'}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
