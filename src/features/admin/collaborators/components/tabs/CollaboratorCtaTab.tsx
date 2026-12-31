'use client';

import ImagePicker from '@/components/shared/ImagePicker';

import type { CollaboratorSettings } from '../CollaboratorPreview';

interface Props {
  settings: CollaboratorSettings;
  disabled?: boolean;
  onChange: (patch: Partial<CollaboratorSettings>) => void;
}

const BG_MODES = [
  { key: 'theme', label: 'Màu theme mặc định' },
  { key: 'custom_gradient', label: 'Gradient tùy chỉnh' },
  { key: 'image', label: 'Ảnh nền + Lớp phủ' },
] as const;

export default function CollaboratorCtaTab({ settings, disabled = false, onChange }: Props) {
  const bgMode = settings.ctaBgMode || 'theme';

  return (
    <div className="space-y-4">
      <div className="space-y-4 rounded-2xl border border-border bg-surface p-5">
        <div>
          <h3 className="text-sm font-semibold text-text">Nội dung kêu gọi hợp tác</h3>
          <p className="mt-1 text-xs text-text-secondary">
            Chỉnh sửa nội dung hiển thị ở khu vực CTA cuối trang.
          </p>
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-text-secondary">Tiêu đề CTA</span>
          <input
            value={settings.ctaTitle || ''}
            disabled={disabled}
            onChange={(e) => onChange({ ctaTitle: e.target.value })}
            className="w-full rounded-lg border border-border bg-surface-secondary px-3 py-2 text-sm text-text outline-none focus:border-primary disabled:opacity-50"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-text-secondary">Mô tả CTA</span>
          <textarea
            rows={4}
            value={settings.ctaDescription || ''}
            disabled={disabled}
            onChange={(e) => onChange({ ctaDescription: e.target.value })}
            className="w-full resize-y rounded-lg border border-border bg-surface-secondary px-3 py-2 text-sm text-text outline-none focus:border-primary disabled:opacity-50"
          />
        </label>
      </div>

      <div className="space-y-4 rounded-2xl border border-border bg-surface p-5">
        <h3 className="text-sm font-semibold text-text">Nút điều hướng</h3>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-text-secondary">Nội dung nút</span>
          <input
            value={settings.ctaButtonText || ''}
            disabled={disabled}
            onChange={(e) => onChange({ ctaButtonText: e.target.value })}
            className="w-full rounded-lg border border-border bg-surface-secondary px-3 py-2 text-sm text-text outline-none focus:border-primary disabled:opacity-50"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-text-secondary">Đường dẫn nút</span>
          <input
            value={settings.ctaButtonUrl || ''}
            disabled={disabled}
            placeholder="/lien-he"
            onChange={(e) => onChange({ ctaButtonUrl: e.target.value })}
            className="w-full rounded-lg border border-border bg-surface-secondary px-3 py-2 text-sm text-text outline-none focus:border-primary disabled:opacity-50"
          />
        </label>
      </div>

      {/* CTA Background */}
      <div className="space-y-4 rounded-2xl border border-border bg-surface p-5">
        <h3 className="text-sm font-semibold text-text">Nền CTA</h3>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {BG_MODES.map((opt) => (
            <button
              key={opt.key}
              type="button"
              disabled={disabled}
              onClick={() => onChange({ ctaBgMode: opt.key })}
              className={`rounded-xl border px-3 py-2.5 text-xs font-medium transition-all disabled:opacity-50 ${
                bgMode === opt.key
                  ? 'border-primary bg-primary-light text-primary-text'
                  : 'border-border bg-background text-text-secondary hover:bg-hover'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {bgMode === 'custom_gradient' && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {(
              [
                {
                  key: 'ctaBgColorStart',
                  label: 'Màu bắt đầu',
                  fallback: '#0f172a',
                },
                {
                  key: 'ctaBgColorEnd',
                  label: 'Màu kết thúc',
                  fallback: '#1e3a5f',
                },
              ] as const
            ).map(({ key, label, fallback }) => (
              <div key={key}>
                <label className="mb-1.5 block text-xs font-medium text-text-secondary">
                  {label}
                </label>

                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    disabled={disabled}
                    value={settings[key] || fallback}
                    onChange={(e) => onChange({ [key]: e.target.value })}
                    className="h-10 w-10 shrink-0 cursor-pointer rounded-lg border border-border"
                  />

                  <input
                    disabled={disabled}
                    value={settings[key] || fallback}
                    onChange={(e) => onChange({ [key]: e.target.value })}
                    className="min-w-0 flex-1 rounded-lg border border-border bg-surface-secondary px-3 py-2 text-sm text-text outline-none focus:border-primary disabled:opacity-50"
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {bgMode === 'image' && (
          <div className="space-y-4">
            <ImagePicker
              label="Ảnh nền CTA"
              value={settings.ctaBgImageUrl || ''}
              disabled={disabled}
              onChange={(url) => onChange({ ctaBgImageUrl: url })}
            />

            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="text-text-secondary">Độ tối lớp phủ</span>
                <span className="font-semibold text-text">
                  {settings.ctaBgOverlayOpacity ?? 60}%
                </span>
              </div>

              <input
                type="range"
                min={0}
                max={100}
                disabled={disabled}
                value={settings.ctaBgOverlayOpacity ?? 60}
                onChange={(e) =>
                  onChange({
                    ctaBgOverlayOpacity: Number(e.target.value),
                  })
                }
                className="w-full accent-primary disabled:opacity-50"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
