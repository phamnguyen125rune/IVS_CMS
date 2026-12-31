'use client';

import { ClientPageSectionCard } from '@/components/admin/client-page-management';
import ImagePicker from '@/components/shared/ImagePicker';
import { Input, Textarea } from '@/components/ui';
import type { AboutSettings } from '@/types/about.type';

interface CtaTabProps {
  settings: AboutSettings;
  disabled?: boolean;
  onChange: (patch: Partial<AboutSettings>) => void;
}

export default function CtaTab({ settings, disabled = false, onChange }: CtaTabProps) {
  return (
    <div className="space-y-3">
      <ClientPageSectionCard title="Nội dung">
        <Input
          label="Tiêu đề"
          value={settings.ctaTitle || ''}
          disabled={disabled}
          onChange={(e) => onChange({ ctaTitle: e.target.value })}
        />

        <Textarea
          label="Mô tả ngắn (tùy chọn)"
          rows={2}
          value={settings.ctaDescription || ''}
          disabled={disabled}
          onChange={(e) => onChange({ ctaDescription: e.target.value })}
        />

        <ImagePicker
          label="Ảnh nền CTA"
          value={settings.ctaImageUrl}
          disabled={disabled}
          onChange={(url) => onChange({ ctaImageUrl: url })}
        />

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <Input
            label="Mô tả ảnh"
            value={settings.ctaImageAlt || ''}
            disabled={disabled}
            onChange={(e) => onChange({ ctaImageAlt: e.target.value })}
          />

          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="text-text-secondary">Độ rõ ảnh nền</span>
              <span className="font-semibold tabular-nums text-text">
                {settings.ctaOverlayOpacity ?? 60}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              disabled={disabled}
              value={settings.ctaOverlayOpacity ?? 60}
              onChange={(e) => onChange({ ctaOverlayOpacity: Number(e.target.value) })}
              className="mt-2 w-full accent-primary"
            />
          </div>
        </div>
      </ClientPageSectionCard>

      <ClientPageSectionCard title="Nút điều hướng">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <Input
            value={settings.ctaPrimaryBtnText || ''}
            disabled={disabled}
            onChange={(e) => onChange({ ctaPrimaryBtnText: e.target.value })}
            placeholder="Tên nút chính"
          />
          <Input
            value={settings.ctaPrimaryBtnUrl || ''}
            disabled={disabled}
            onChange={(e) => onChange({ ctaPrimaryBtnUrl: e.target.value })}
            placeholder="Link nút chính (/tuyen-dung)"
          />
          <Input
            value={settings.ctaSecondaryBtnText || ''}
            disabled={disabled}
            onChange={(e) => onChange({ ctaSecondaryBtnText: e.target.value })}
            placeholder="Tên nút phụ (tùy chọn)"
          />
          <Input
            value={settings.ctaSecondaryBtnUrl || ''}
            disabled={disabled}
            onChange={(e) => onChange({ ctaSecondaryBtnUrl: e.target.value })}
            placeholder="Link nút phụ (tùy chọn)"
          />
        </div>
      </ClientPageSectionCard>
    </div>
  );
}
