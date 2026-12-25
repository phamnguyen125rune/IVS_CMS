'use client';

import { Input, Textarea } from '@/components/ui';
import ImagePicker from '@/components/shared/ImagePicker';
import type { AboutSettings } from '@/types/about.type';

interface SeoTabProps {
  settings: AboutSettings;
  disabled?: boolean;
  onChange: (patch: Partial<AboutSettings>) => void;
}

export default function SeoTab({ settings, disabled = false, onChange }: SeoTabProps) {
  const titleLen = (settings.seoTitle || '').length;
  const descLen = (settings.seoDescription || '').length;

  return (
    <div className="space-y-4">
      <div className="space-y-4 rounded-2xl border border-border bg-surface p-5">
        <h3 className="text-sm font-semibold text-text">SEO</h3>

        <Input
          label="Meta Title"
          hint={`${titleLen}/70 ký tự khuyến nghị`}
          maxLength={255}
          value={settings.seoTitle || ''}
          disabled={disabled}
          onChange={(e) => onChange({ seoTitle: e.target.value })}
        />

        <Textarea
          label="Meta Description"
          hint={`${descLen}/160 ký tự khuyến nghị`}
          rows={3}
          maxLength={320}
          value={settings.seoDescription || ''}
          disabled={disabled}
          onChange={(e) => onChange({ seoDescription: e.target.value })}
        />

        <ImagePicker
          label="Ảnh chia sẻ"
          value={settings.seoOgImageUrl}
          disabled={disabled}
          onChange={(url) => onChange({ seoOgImageUrl: url })}
        />
      </div>

      <div className="space-y-2 rounded-2xl border border-border bg-surface p-5">
        <div className="text-xs font-medium text-text-muted">Xem trước tìm kiếm</div>
        <div className="space-y-1 rounded-xl border border-border bg-background p-4">
          <div className="text-xs text-text-muted">https://example.com/about</div>
          <div className="text-base font-medium text-blue-600 dark:text-blue-400">
            {settings.seoTitle || settings.heroTitle}
          </div>
          <p className="line-clamp-2 text-xs text-text-secondary">
            {settings.seoDescription || settings.heroDescription}
          </p>
        </div>
      </div>
    </div>
  );
}
