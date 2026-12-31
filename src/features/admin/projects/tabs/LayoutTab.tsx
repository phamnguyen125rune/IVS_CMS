'use client';

import { Eye, EyeOff } from 'lucide-react';
import {
  ClientPageCollectionItem,
  ClientPageSectionCard,
} from '@/components/admin/client-page-management';
import ReorderButtons from '@/components/shared/ReorderButtons';
import {
  normalizeProjectSectionOrder,
  PROJECT_SECTION_META,
} from '@/features/projects/project.constants';
import type { ProjectDraft, ProjectSectionKey, ProjectSettings } from '@/types/project.type';

interface LayoutTabProps {
  draft: ProjectDraft;
  disabled?: boolean;
  onPatchSettings: (patch: Partial<ProjectSettings>) => void;
}

const SHOW_FIELD_MAP: Record<ProjectSectionKey, keyof ProjectSettings> = {
  meta: 'showMeta',
  results: 'showResults',
  overview: 'showOverview',
  richContent: 'showRichContent',
  challengeSolution: 'showChallengeSolution',
  gallery: 'showGallery',
  testimonial: 'showTestimonial',
};

const EXTRA_TOGGLES: Array<{ key: keyof ProjectSettings; label: string; desc: string }> = [
  {
    key: 'showHero',
    label: 'Hero Banner đầu trang',
    desc: 'Ảnh nền/gradient, tiêu đề, năm và nút website.',
  },
  {
    key: 'showTechStack',
    label: 'Box Công nghệ sử dụng (Sidebar)',
    desc: 'Danh sách chip công nghệ ở cột phải.',
  },
  {
    key: 'showCta',
    label: 'Box Kêu gọi tư vấn CTA (Sidebar)',
    desc: 'Thẻ liên hệ nổi bật ở cột phải.',
  },
  { key: 'showRelated', label: 'Dự án tương tự (Sidebar)', desc: 'Tự gợi ý dự án cùng lĩnh vực.' },
];

export default function LayoutTab({ draft, disabled = false, onPatchSettings }: LayoutTabProps) {
  const { settings } = draft.content;
  const order = normalizeProjectSectionOrder(settings.sectionOrder);

  const handleMove = (from: number, to: number) => {
    if (to < 0 || to >= order.length) return;
    const next = [...order];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onPatchSettings({ sectionOrder: next });
  };

  const getCountText = (key: ProjectSectionKey) => {
    if (key === 'meta') return `${draft.content.metaItems.length} thẻ`;
    if (key === 'results') return `${draft.content.results.length} chỉ số`;
    if (key === 'overview') return `${draft.content.overviewParagraphs.length} đoạn`;
    if (key === 'challengeSolution') {
      return `${draft.content.challenges.length} / ${draft.content.solutions.length} ý`;
    }
    if (key === 'gallery') return `${draft.content.gallery.length} ảnh`;
    return null;
  };

  return (
    <div className="space-y-3">
      <ClientPageSectionCard
        title="Thứ tự các khối nội dung"
        description="Sắp xếp thứ tự và bật/tắt các khu vực hiển thị trên trang chi tiết dự án."
      >
        <div className="space-y-2">
          {order.map((key, index) => {
            const meta = PROJECT_SECTION_META[key];
            const field = SHOW_FIELD_MAP[key];
            const visible = Boolean(settings[field]);
            const countText = getCountText(key);

            return (
              <ClientPageCollectionItem
                key={key}
                hidden={!visible}
                actions={
                  <>
                    <ReorderButtons
                      index={index}
                      total={order.length}
                      disabled={disabled}
                      onMove={handleMove}
                    />
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() =>
                        onPatchSettings({ [field]: !visible } as Partial<ProjectSettings>)
                      }
                      className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                        visible
                          ? 'border-success bg-success-light text-success'
                          : 'border-border bg-surface text-text-muted hover:bg-hover'
                      }`}
                    >
                      {visible ? <Eye size={14} /> : <EyeOff size={14} />}
                      {visible ? 'Đang hiện' : 'Đang ẩn'}
                    </button>
                  </>
                }
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary-light text-xs font-bold tabular-nums text-primary-text">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-text">{meta.label}</span>
                      {countText && (
                        <span className="text-xs text-text-secondary">· {countText}</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-text-muted">{meta.description}</p>
                  </div>
                </div>
              </ClientPageCollectionItem>
            );
          })}
        </div>
      </ClientPageSectionCard>

      <ClientPageSectionCard title="Khối cố định (Hero & Sidebar)">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {EXTRA_TOGGLES.map(({ key, label, desc }) => {
            const visible = Boolean(settings[key]);
            return (
              <button
                key={key}
                type="button"
                disabled={disabled}
                onClick={() => onPatchSettings({ [key]: !visible } as Partial<ProjectSettings>)}
                className={`flex items-center justify-between gap-3 rounded-lg border p-3 text-left transition-colors disabled:opacity-50 ${
                  visible
                    ? 'border-primary/40 bg-primary-light/40'
                    : 'border-border bg-surface-secondary opacity-70'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-text">{label}</div>
                  <div className="mt-0.5 text-[11px] text-text-muted">{desc}</div>
                </div>
                {visible ? (
                  <Eye size={15} className="shrink-0 text-primary" />
                ) : (
                  <EyeOff size={15} className="shrink-0 text-text-muted" />
                )}
              </button>
            );
          })}
        </div>
      </ClientPageSectionCard>
    </div>
  );
}
