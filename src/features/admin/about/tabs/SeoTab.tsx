'use client';

import { ClientPageSectionCard } from '@/components/admin/client-page-management';
import ImagePicker from '@/components/shared/ImagePicker';
import { Input, Textarea } from '@/components/ui';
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
    <div className="space-y-3">
      <ClientPageSectionCard title="SEO">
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
      </ClientPageSectionCard>

      <ClientPageSectionCard title="Xem trước tìm kiếm">
        <div className="space-y-1 rounded-md border border-border bg-background p-3">
          <div className="text-xs text-text-muted">https://example.com/about</div>
          <div className="text-base font-medium text-blue-600 dark:text-blue-400">
            {settings.seoTitle || settings.heroTitle}
          </div>
          <p className="line-clamp-2 text-xs text-text-secondary">
            {settings.seoDescription || settings.heroDescription}
          </p>
        </div>
      </ClientPageSectionCard>
    </div>
  );
}
