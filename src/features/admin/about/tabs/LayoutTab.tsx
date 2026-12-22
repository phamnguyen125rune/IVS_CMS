'use client';

import { Eye, EyeOff } from 'lucide-react';
import ReorderButtons from '@/components/shared/ReorderButtons';
import type { AboutSectionKey, AboutSettings } from '@/types/about.type';
import {
  ABOUT_SECTION_META,
  normalizeSectionOrder,
} from '@/features/about/about.constants';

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

  const getBadgeText = (key: AboutSectionKey) => {
    if (key === 'values') return `${counts.values} thẻ`;
    if (key === 'timeline') return `${counts.timeline} mốc`;
    if (key === 'team') return `${counts.team} thành viên`;
    return null;
  };

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold text-text">Thứ tự hiển thị</h3>

      <div className="space-y-3">
        {order.map((key, index) => {
          const meta = ABOUT_SECTION_META[key];
          const field = SHOW_FIELD_MAP[key];
          const visible = Boolean(settings[field]);
          const badge = getBadgeText(key);

          return (
            <div
              key={key}
              className={`flex flex-col justify-between gap-3 rounded-2xl border border-border bg-surface p-4 transition-opacity sm:flex-row sm:items-center ${
                visible ? 'opacity-100' : 'opacity-65'
              }`}
            >
              <div className="flex min-w-0 items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary-light text-xs font-bold text-primary-text">
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-text">{meta.label}</span>
                    {badge && (
                      <span className="rounded-full bg-surface-tertiary px-2 py-0.5 text-[11px] font-medium text-text-secondary">
                        {badge}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-text-muted">{meta.description}</p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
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
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                    visible
                      ? 'border-success bg-success-light text-success'
                      : 'border-border bg-surface-secondary text-text-muted hover:bg-hover'
                  }`}
                >
                  {visible ? <Eye size={14} /> : <EyeOff size={14} />}
                  {visible ? 'Đang hiện' : 'Đang ẩn'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
