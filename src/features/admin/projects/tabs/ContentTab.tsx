'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { Plus, Trash2 } from 'lucide-react';
import { Button, Input, Textarea } from '@/components/ui';
import ReorderButtons from '@/components/shared/ReorderButtons';
import { createItemId } from '@/features/projects/project.constants';
import type { ProjectSettings } from '@/types/project.type';

const RichTextEditor = dynamic(
  () => import('@/features/admin/posts/components/RichTextEditor'),
  {
    ssr: false,
    loading: () => (
      <div className="h-64 animate-pulse rounded-xl border border-border bg-surface-secondary" />
    ),
  }
);

interface ContentTabProps {
  settings: ProjectSettings;
  overviewParagraphs: string[];
  richContentHtml: string;
  disabled?: boolean;
  onPatchSettings: (patch: Partial<ProjectSettings>) => void;
  onChangeOverview: (paragraphs: string[]) => void;
  onChangeRichHtml: (html: string) => void;
  onPendingChange?: (pending: boolean) => void;
}

export default function ContentTab({
  settings,
  overviewParagraphs,
  richContentHtml,
  disabled = false,
  onPatchSettings,
  onChangeOverview,
  onChangeRichHtml,
  onPendingChange,
}: ContentTabProps) {
  const [itemKeys, setItemKeys] = useState<string[]>(() =>
    overviewParagraphs.map((_, i) => `ov-${i}`)
  );

  const addParagraph = () => {
    setItemKeys((prev) => [...prev, createItemId('ov')]);
    onChangeOverview([...overviewParagraphs, '']);
  };

  const removeParagraph = (idx: number) => {
    setItemKeys((prev) => prev.filter((_, i) => i !== idx));
    onChangeOverview(overviewParagraphs.filter((_, i) => i !== idx));
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= overviewParagraphs.length) return;
    const next = [...overviewParagraphs];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);

    setItemKeys((prev) => {
      const base =
        prev.length === overviewParagraphs.length
          ? [...prev]
          : overviewParagraphs.map((_, i) => prev[i] || createItemId('ov'));
      const [movedKey] = base.splice(from, 1);
      base.splice(to, 0, movedKey);
      return base;
    });

    onChangeOverview(next);
  };

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-2xl border border-border bg-surface p-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-text">Tổng quan dự án</h3>
          {!disabled && (
            <Button size="sm" onClick={addParagraph}>
              <Plus size={14} /> Thêm đoạn
            </Button>
          )}
        </div>
        <Input
          label="Tiêu đề khối tổng quan"
          value={settings.overviewTitle || ''}
          disabled={disabled}
          onChange={(e) => onPatchSettings({ overviewTitle: e.target.value })}
          placeholder="Tổng quan dự án"
        />

        {overviewParagraphs.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border py-6 text-center text-xs text-text-muted">
            Chưa có đoạn văn tổng quan nào.
          </p>
        ) : (
          overviewParagraphs.map((paragraph, idx) => (
            <div
              key={itemKeys[idx] || `ov-fallback-${idx}`}
              className="space-y-2 rounded-xl border border-border bg-surface-secondary p-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-text-muted">Đoạn #{idx + 1}</span>
                <div className="flex items-center gap-1">
                  <ReorderButtons
                    index={idx}
                    total={overviewParagraphs.length}
                    disabled={disabled}
                    onMove={move}
                  />
                  {!disabled && (
                    <button
                      type="button"
                      onClick={() => removeParagraph(idx)}
                      className="rounded-lg border border-border p-1.5 text-error hover:bg-error-light"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
              <Textarea
                rows={3}
                value={paragraph}
                disabled={disabled}
                onChange={(e) =>
                  onChangeOverview(
                    overviewParagraphs.map((p, i) => (i === idx ? e.target.value : p))
                  )
                }
              />
            </div>
          ))
        )}
      </div>

      {/* Rich HTML Block via CKEditor 5 */}
      <div className="space-y-3 rounded-2xl border border-border bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-text">Khối nội dung HTML nâng cao (CKEditor)</h3>
            <p className="text-xs text-text-muted">
              Dùng khi cần định dạng phong phú (bảng, ảnh, video, heading). Đoạn văn ngắn thông thường có thể viết ở mục Tổng quan phía trên.
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-text">
            <input
              type="checkbox"
              checked={settings.showRichContent}
              disabled={disabled}
              onChange={(e) => onPatchSettings({ showRichContent: e.target.checked })}
              className="h-4 w-4 accent-primary"
            />
            Hiển thị khối này
          </label>
        </div>

        <Input
          label="Tiêu đề khối HTML"
          value={settings.richContentTitle || ''}
          disabled={disabled}
          onChange={(e) => onPatchSettings({ richContentTitle: e.target.value })}
          placeholder="Phân tích chi tiết"
        />

        <div className="project-ckeditor-compact overflow-hidden rounded-xl border border-border bg-white text-slate-900">
          <style
            dangerouslySetInnerHTML={{
              __html: `
                .project-ckeditor-compact .ck-editor__editable_inline {
                  min-height: 280px !important;
                  padding: 1.25rem !important;
                }
              `,
            }}
          />
          <RichTextEditor
            value={richContentHtml}
            onChange={onChangeRichHtml}
            onPendingChange={onPendingChange}
            readOnly={disabled}
            placeholder="Soạn nội dung chi tiết dự án (hỗ trợ ảnh, bảng, video, heading...)"
          />
        </div>
      </div>
    </div>
  );
}
