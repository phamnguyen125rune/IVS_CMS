'use client';

import { Eye, EyeOff } from 'lucide-react';
import {
  ClientPageCollectionItem,
  ClientPageSectionCard,
} from '@/components/admin/client-page-management';
import ReorderButtons from '@/components/shared/ReorderButtons';
import { ABOUT_SECTION_META, normalizeSectionOrder } from '@/features/about/about.constants';
import type { AboutSectionKey, AboutSettings } from '@/types/about.type';

interface LayoutTabProps {
  settings: AboutSettings;
  counts: { values: number; timeline: number; team: number };
  disabled?: boolean;
  onChange: (patch: Partial<AboutSettings>) => void;
}

const SHOW_FIELD_MAP: Record<AboutSectionKey, keyof AboutSettings> = {
  hero: 'showHero',
  values: 'showValues',
  timeline: 'showTimeline',
  team: 'showTeam',
  cta: 'showCta',
};

export default function LayoutTab({
  settings,
  counts,
  disabled = false,
  onChange,
}: LayoutTabProps) {
  const order = normalizeSectionOrder(settings.sectionOrder);

  const handleMove = (from: number, to: number) => {
    if (to < 0 || to >= order.length) return;
    const next = [...order];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange({ sectionOrder: next });
  };

  const getCountText = (key: AboutSectionKey) => {
    if (key === 'values') return `${counts.values} thẻ`;
    if (key === 'timeline') return `${counts.timeline} mốc`;
    if (key === 'team') return `${counts.team} thành viên`;
    return null;
  };

  return (
    <ClientPageSectionCard
      title="Thứ tự hiển thị"
      description="Sắp xếp thứ tự và bật/tắt các khu vực hiển thị trên trang Giới thiệu."
    >
      <div className="space-y-2">
        {order.map((key, index) => {
          const meta = ABOUT_SECTION_META[key];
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
                    onClick={() => onChange({ [field]: !visible } as Partial<AboutSettings>)}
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
  );
}
