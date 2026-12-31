'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, LayoutGrid, RotateCcw, Type } from 'lucide-react';
import {
  ClientPageActionBar,
  ClientPagePreviewPane,
  ClientPageSectionCard,
  ClientPageShell,
  ClientPageSkeleton,
  ClientPageSplitLayout,
  ListTabs,
  LIST_BUTTON_STYLES,
  type ListTabItem,
} from '@/components/admin/client-page-management';
import { useAdminPageHeader } from '@/components/layout/admin/AdminPageHeaderContext';
import { createAppearanceStyle, useAppearance } from '@/components/theme/ThemeProvider';
import { useToast } from '@/components/ui';
import { appearanceService } from '@/services/appearance.service';
import {
  APPEARANCE_FONTS,
  DEFAULT_APPEARANCE,
  type AdminContentPadding,
  type AppearanceConfig,
  type AppearanceFontFamily,
  type AppearanceScope,
  type LayoutPreset,
} from '@/types/appearance.type';

const SCOPE_TABS: ListTabItem[] = [
  { key: 'client', label: 'Trang khách hàng' },
  { key: 'admin', label: 'Trang quản trị' },
];

const SCOPE_LABELS: Record<AppearanceScope, string> = {
  client: 'Trang khách hàng',
  admin: 'Trang quản trị',
};

const COLORS = ['#2563eb', '#7c3aed', '#16a34a', '#ea580c', '#dc2626', '#0891b2'];
const FONT_KEYS: AppearanceFontFamily[] = ['inter', 'beVietnamPro', 'plusJakarta', 'roboto'];

const LAYOUTS: { value: LayoutPreset; label: string; description: string }[] = [
  { value: 'compact', label: 'Gọn', description: 'Ưu tiên nội dung, vùng hiển thị hẹp hơn' },
  { value: 'standard', label: 'Tiêu chuẩn', description: 'Cân bằng giữa nội dung và khoảng trắng' },
  { value: 'wide', label: 'Rộng', description: 'Tận dụng nhiều không gian màn hình' },
];

const ADMIN_PADDING_BREAKPOINTS: {
  key: keyof AdminContentPadding;
  label: string;
}[] = [
  { key: 'mobile', label: 'Điện thoại (< 640px)' },
  { key: 'tablet', label: 'Máy tính bảng (≥ 640px)' },
  { key: 'desktop', label: 'Máy tính (≥ 1024px)' },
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

  useAdminPageHeader({
    title: 'Quản lý Giao diện',
    description:
      'Tùy chỉnh màu chủ đạo, phông chữ, bố cục và khoảng đệm cho trang khách hàng và trang quản trị.',
  });

  const [scope, setScope] = useState<AppearanceScope>('client');
  const [showPreview, setShowPreview] = useState(true);
  const [savedConfigs, setSavedConfigs] = useState<ScopeConfigs>(INITIAL_CONFIGS);
  const [configs, setConfigs] = useState<ScopeConfigs>(INITIAL_CONFIGS);
  const [loaded, setLoaded] = useState<LoadedScopes>({ client: false, admin: false });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [colorDraft, setColorDraft] = useState(DEFAULT_APPEARANCE.primaryColor);

  const loadAppearances = useCallback(async () => {
    setLoading(true);
    try {
      const [clientResult, adminResult] = await Promise.allSettled([
        appearanceService.getClientAppearance({ cache: 'no-store' }),
        appearanceService.getAdminAppearance({ cache: 'no-store' }),
      ]);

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

      setSavedConfigs(nextConfigs);
      setConfigs(nextConfigs);
      setLoaded(nextLoaded);
      setColorDraft(nextConfigs[scope].primaryColor);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast]);

  useEffect(() => {
    void loadAppearances();
  }, [loadAppearances]);

  const config = configs[scope];
  const savedConfig = savedConfigs[scope];
  const isDirty = useMemo(
    () => JSON.stringify(config) !== JSON.stringify(savedConfig),
    [config, savedConfig]
  );
  const previewStyle = useMemo(() => createAppearanceStyle(config), [config]);
  const isColorValid = /^#[0-9a-fA-F]{6}$/.test(colorDraft);

  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!isDirty) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  const updateConfig = (patch: Partial<AppearanceConfig>) => {
    setConfigs((current) => ({
      ...current,
      [scope]: { ...current[scope], ...patch },
    }));
  };

  const updateAdminContentPadding = (
    breakpoint: keyof AdminContentPadding,
    axis: keyof AdminContentPadding['mobile'],
    rawValue: string
  ) => {
    const value = Number(rawValue);
    if (!Number.isInteger(value) || value < 0 || value > 128) return;

    updateConfig({
      adminContentPadding: {
        ...config.adminContentPadding,
        [breakpoint]: {
          ...config.adminContentPadding[breakpoint],
          [axis]: value,
        },
      },
    });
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
      setSavedConfigs((current) => ({ ...current, [scope]: saved }));
      setConfigs((current) => ({ ...current, [scope]: saved }));
      if (scope === 'admin') applyAdminAppearance(saved);
      setColorDraft(saved.primaryColor);
      toast.success(`Đã lưu giao diện ${SCOPE_LABELS[scope].toLowerCase()}.`);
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

  const discardChanges = () => {
    setConfigs((current) => ({ ...current, [scope]: savedConfigs[scope] }));
    setColorDraft(savedConfigs[scope].primaryColor);
    toast.info('Đã hủy thay đổi.');
  };

  const resetDefaults = () => {
    setConfigs((current) => ({ ...current, [scope]: DEFAULT_APPEARANCE }));
    setColorDraft(DEFAULT_APPEARANCE.primaryColor);
  };

  const editorContent = (
    <div className="space-y-3">
      <ClientPageSectionCard title="Màu chủ đạo">
        <div className="flex flex-wrap items-center gap-3">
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
              className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-border"
              style={{ backgroundColor: color }}
            >
              {config.primaryColor.toLowerCase() === color && (
                <Check size={16} className="text-white" />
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
            className="h-9 w-11 cursor-pointer rounded-md border border-border bg-transparent p-1"
          />
          <label className="flex items-center gap-2">
            <span className="text-xs font-medium text-text-secondary">HEX</span>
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
              className="w-28 rounded-md border border-border bg-surface px-2.5 py-1.5 font-mono text-sm text-text"
              aria-invalid={!isColorValid}
            />
          </label>
        </div>
        {!isColorValid && (
          <p className="text-xs text-error">Nhập mã màu HEX hợp lệ, ví dụ #2563eb.</p>
        )}
      </ClientPageSectionCard>

      <ClientPageSectionCard
        title="Phông chữ"
        actions={<Type size={16} className="text-text-secondary" aria-hidden="true" />}
      >
        <div className="grid gap-2 sm:grid-cols-2">
          {FONT_KEYS.map((value) => {
            const font = APPEARANCE_FONTS[value];
            const selected = config.fontFamily === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => updateConfig({ fontFamily: value })}
                className={`rounded-lg border p-3 text-left transition-colors ${
                  selected
                    ? 'border-primary bg-primary-light'
                    : 'border-border bg-background hover:border-primary/60'
                }`}
                aria-pressed={selected}
              >
                <span
                  className="block text-sm font-semibold text-text"
                  style={{ fontFamily: font.stack }}
                >
                  {font.label}
                </span>
                <span
                  className="mt-0.5 block text-xs text-text-secondary"
                  style={{ fontFamily: font.stack }}
                >
                  Tiếng Việt có dấu: ă â đ ê ô ơ ư
                </span>
              </button>
            );
          })}
        </div>
      </ClientPageSectionCard>

      <ClientPageSectionCard
        title="Bố cục"
        actions={<LayoutGrid size={16} className="text-text-secondary" aria-hidden="true" />}
      >
        <div className="grid gap-2 sm:grid-cols-3">
          {LAYOUTS.map((layout) => {
            const selected = config.layoutPreset === layout.value;
            return (
              <button
                key={layout.value}
                type="button"
                onClick={() => updateConfig({ layoutPreset: layout.value })}
                className={`rounded-lg border p-3 text-left transition-colors ${
                  selected
                    ? 'border-primary bg-primary-light'
                    : 'border-border bg-background hover:border-primary/60'
                }`}
                aria-pressed={selected}
              >
                <span className="block text-sm font-semibold text-text">{layout.label}</span>
                <span className="mt-0.5 block text-xs text-text-secondary">
                  {layout.description}
                </span>
              </button>
            );
          })}
        </div>
      </ClientPageSectionCard>

      {scope === 'admin' && (
        <ClientPageSectionCard
          title="Padding nội dung quản trị"
          description="Điều chỉnh khoảng đệm quanh nội dung theo kích thước màn hình (0–128px)."
        >
          <div className="grid gap-2 sm:grid-cols-3">
            {ADMIN_PADDING_BREAKPOINTS.map(({ key, label }) => (
              <div key={key} className="rounded-lg border border-border bg-background p-3">
                <h3 className="mb-2 text-xs font-semibold text-text">{label}</h3>
                <div className="space-y-2">
                  <label className="block text-xs text-text-secondary">
                    Trái / phải
                    <span className="mt-1 flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        max={128}
                        step={1}
                        value={config.adminContentPadding[key].horizontal}
                        onChange={(event) =>
                          updateAdminContentPadding(key, 'horizontal', event.target.value)
                        }
                        className="h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm text-text outline-none focus:border-primary"
                      />
                      <span>px</span>
                    </span>
                  </label>
                  <label className="block text-xs text-text-secondary">
                    Trên / dưới
                    <span className="mt-1 flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        max={128}
                        step={1}
                        value={config.adminContentPadding[key].vertical}
                        onChange={(event) =>
                          updateAdminContentPadding(key, 'vertical', event.target.value)
                        }
                        className="h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm text-text outline-none focus:border-primary"
                      />
                      <span>px</span>
                    </span>
                  </label>
                </div>
              </div>
            ))}
          </div>
        </ClientPageSectionCard>
      )}
    </div>
  );

  const previewContent = (
    <ClientPagePreviewPane title="Xem trước">
      <div
        className={`appearance-scope min-h-[420px] p-5 ${
          scope === 'client' ? 'client-appearance' : 'admin-appearance'
        } ${config.themeMode === 'dark' ? 'dark' : ''}`}
        data-appearance-scope={scope}
        data-layout={config.layoutPreset}
        style={previewStyle}
      >
        <div
          className={`mx-auto rounded-lg border border-border bg-surface ${
            scope === 'client' ? 'max-w-7xl p-5' : 'admin-content-padding-preview max-w-5xl'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <p className="text-base font-bold text-text">IVS CMS</p>
              <p className="text-xs text-text-muted">{SCOPE_LABELS[scope]}</p>
            </div>
            <button
              type="button"
              className="rounded-md px-3.5 py-2 text-sm font-semibold text-primary-foreground"
              style={{ backgroundColor: config.primaryColor }}
            >
              Nút chính
            </button>
          </div>

          <div className="mt-4 space-y-3">
            <h3 className="text-lg font-bold text-text">
              Tiêu đề mẫu hiển thị với phông {APPEARANCE_FONTS[config.fontFamily].label}
            </h3>
            <p className="text-sm leading-relaxed text-text-secondary">
              Nội dung tiếng Việt đầy đủ dấu: ă â đ ê ô ơ ư — dùng để kiểm tra độ rõ nét, màu sắc
              nhấn và mật độ bố cục{' '}
              <strong>{LAYOUTS.find((item) => item.value === config.layoutPreset)?.label}</strong>.
            </p>
            <div className="grid gap-3 pt-2 sm:grid-cols-3">
              {['Thẻ thông tin 1', 'Thẻ thông tin 2', 'Thẻ thông tin 3'].map((card) => (
                <div
                  key={card}
                  className="rounded-md border border-border bg-surface-secondary p-3"
                >
                  <div
                    className="mb-1.5 h-1.5 w-10 rounded-full"
                    style={{ backgroundColor: config.primaryColor }}
                  />
                  <div className="text-sm font-semibold text-text">{card}</div>
                  <div className="mt-0.5 text-xs text-text-muted">Mô tả ngắn mẫu</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </ClientPagePreviewPane>
  );

  return (
    <ClientPageShell>
      <ClientPageActionBar
        isDirty={isDirty}
        onSave={save}
        saving={saving}
        saveLabel="Lưu giao diện"
        saveDisabled={!loaded[scope] || !isColorValid || loading}
        onDiscard={discardChanges}
        showPreview={showPreview}
        onTogglePreview={() => setShowPreview((value) => !value)}
        liveHref={scope === 'client' ? '/' : '/admin/tong-quan'}
        onRefresh={() => void loadAppearances()}
        refreshing={loading}
        busy={saving}
        extraActions={[
          {
            key: 'reset-default',
            label: 'Mặc định',
            icon: RotateCcw,
            disabled: !loaded[scope] || loading,
            style: LIST_BUTTON_STYLES.warningLight,
            onClick: resetDefaults,
          },
        ]}
      />

      <div className="rounded-lg border border-border bg-surface p-2">
        <ListTabs
          label="Phạm vi giao diện"
          tabs={SCOPE_TABS}
          activeTab={scope}
          onChange={(key) => selectScope(key as AppearanceScope)}
        />
      </div>

      {loading ? (
        <ClientPageSkeleton
          showPreview={showPreview}
          cards={3}
          label="Đang tải cấu hình giao diện..."
        />
      ) : (
        <ClientPageSplitLayout
          showPreview={showPreview}
          editor={editorContent}
          preview={previewContent}
        />
      )}
    </ClientPageShell>
  );
}
