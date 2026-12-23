'use client';

import { Input, Textarea } from '@/components/ui';
import ImagePicker from '@/components/shared/ImagePicker';
import type { AboutHeroBgMode, AboutSettings } from '@/types/about.type';

interface HeroTabProps {
  settings: AboutSettings;
  disabled?: boolean;
  onChange: (patch: Partial<AboutSettings>) => void;
}

export default function HeroTab({ settings, disabled = false, onChange }: HeroTabProps) {
  const bgMode = settings.heroBgMode || 'theme';

  return (
    <div className="space-y-4">
      <div className="space-y-4 rounded-2xl border border-border bg-surface p-5">
        <h3 className="text-sm font-semibold text-text">Nội dung</h3>

        <Input
          label="Nhãn nhỏ"
          value={settings.heroEyebrow || ''}
          disabled={disabled}
          onChange={(e) => onChange({ heroEyebrow: e.target.value })}
          placeholder="Về chúng tôi"
        />

        <Input
          label="Tiêu đề chính"
          required
          value={settings.heroTitle || ''}
          disabled={disabled}
          onChange={(e) => onChange({ heroTitle: e.target.value })}
        />

        <Textarea
          label="Đoạn mô tả giới thiệu"
          rows={4}
          value={settings.heroDescription || ''}
          disabled={disabled}
          onChange={(e) => onChange({ heroDescription: e.target.value })}
        />
      </div>

      <div className="space-y-4 rounded-2xl border border-border bg-surface p-5">
        <h3 className="text-sm font-semibold text-text">Nền Hero</h3>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {(
            [
              { key: 'theme', label: 'Màu theme mặc định' },
              { key: 'custom_gradient', label: 'Gradient tùy chỉnh' },
              { key: 'image', label: 'Ảnh nền + Lớp phủ' },
            ] as { key: AboutHeroBgMode; label: string }[]
          ).map((opt) => (
            <button
              key={opt.key}
              type="button"
              disabled={disabled}
              onClick={() => onChange({ heroBgMode: opt.key })}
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
                { key: 'heroBgColorStart', label: 'Màu bắt đầu', fallback: '#0f172a' },
                { key: 'heroBgColorEnd', label: 'Màu kết thúc', fallback: '#1e3a5f' },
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
                    className="h-10 w-10 cursor-pointer rounded-lg border border-border"
                  />
                  <Input
                    disabled={disabled}
                    value={settings[key] || fallback}
                    onChange={(e) => onChange({ [key]: e.target.value })}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {bgMode === 'image' && (
          <div className="space-y-4">
            <ImagePicker
              label="Ảnh nền Hero"
              value={settings.heroBgImageUrl}
              disabled={disabled}
              onChange={(url) => onChange({ heroBgImageUrl: url })}
            />
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="text-text-secondary">Độ tối lớp phủ</span>
                <span className="font-semibold text-text">
                  {settings.heroBgOverlayOpacity ?? 60}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                disabled={disabled}
                value={settings.heroBgOverlayOpacity ?? 60}
                onChange={(e) => onChange({ heroBgOverlayOpacity: Number(e.target.value) })}
                className="w-full accent-primary"
              />
            </div>
          </div>
        )}
      </div>

      <div className="space-y-4 rounded-2xl border border-border bg-surface p-5">
        <h3 className="text-sm font-semibold text-text">Nút hành động</h3>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <Input
            value={settings.heroPrimaryBtnText || ''}
            disabled={disabled}
            onChange={(e) => onChange({ heroPrimaryBtnText: e.target.value })}
            placeholder="Tên nút chính"
          />
          <Input
            value={settings.heroPrimaryBtnUrl || ''}
            disabled={disabled}
            onChange={(e) => onChange({ heroPrimaryBtnUrl: e.target.value })}
            placeholder="Link nút chính (/lien-he)"
          />
          <Input
            value={settings.heroSecondaryBtnText || ''}
            disabled={disabled}
            onChange={(e) => onChange({ heroSecondaryBtnText: e.target.value })}
            placeholder="Tên nút phụ"
          />
          <Input
            value={settings.heroSecondaryBtnUrl || ''}
            disabled={disabled}
            onChange={(e) => onChange({ heroSecondaryBtnUrl: e.target.value })}
            placeholder="Link nút phụ"
          />
        </div>
      </div>
    </div>
  );
}
