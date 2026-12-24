'use client';

import { useSyncExternalStore } from 'react';
import { Input, Textarea } from '@/components/ui';
import ImagePicker from '@/components/shared/ImagePicker';
import type { ProjectDraft, ProjectSettings } from '@/types/project.type';

interface SeoTabProps {
  draft: ProjectDraft;
  disabled?: boolean;
  onPatchSettings: (patch: Partial<ProjectSettings>) => void;
}

const emptySubscribe = () => () => {};

/** Matches About SeoTab.tsx: character recommendations, ImagePicker, and live Google SERP preview. */
export default function SeoTab({ draft, disabled = false, onPatchSettings }: SeoTabProps) {
  const { settings } = draft.content;
  const titleLen = (settings.seoTitle || '').length;
  const descLen = (settings.seoDescription || '').length;
  const previewSlug = draft.slug || 'du-an-moi';
  const origin = useSyncExternalStore(
    emptySubscribe,
    () => window.location.origin,
    () => ''
  );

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
          onChange={(e) => onPatchSettings({ seoTitle: e.target.value })}
        />

        <Textarea
          label="Meta Description"
          hint={`${descLen}/160 ký tự khuyến nghị`}
          rows={3}
          maxLength={320}
          value={settings.seoDescription || ''}
          disabled={disabled}
          onChange={(e) => onPatchSettings({ seoDescription: e.target.value })}
        />

        <ImagePicker
          label="Ảnh chia sẻ (OpenGraph)"
          value={settings.seoOgImageUrl}
          disabled={disabled}
          onChange={(url) => onPatchSettings({ seoOgImageUrl: url })}
        />
      </div>

      <div className="space-y-2 rounded-2xl border border-border bg-surface p-5">
        <div className="text-xs font-medium text-text-muted">Xem trước tìm kiếm</div>
        <div className="space-y-1 rounded-xl border border-border bg-background p-4">
          <div className="text-xs text-text-muted">
            {origin}/vi/du-an/{previewSlug}
          </div>
          <div className="text-base font-medium text-blue-600 dark:text-blue-400">
            {settings.seoTitle || draft.title || 'Tiêu đề dự án'}
          </div>
          <p className="line-clamp-2 text-xs text-text-secondary">
            {settings.seoDescription || draft.summary || 'Mô tả ngắn dự án sẽ hiển thị tại đây.'}
          </p>
        </div>
      </div>
    </div>
  );
}
