'use client';

import { ArrowDown, ArrowUp, Eye, EyeOff } from 'lucide-react';

import type { CollaboratorSettings } from '../CollaboratorPreview';

interface Props {
  settings: CollaboratorSettings;
  disabled?: boolean;
  onChange: (patch: Partial<CollaboratorSettings>) => void;
}

const SECTION_LABELS: Record<string, string> = {
  hero: 'Banner giới thiệu',
  collaborators: 'Danh sách đối tác',
  cta: 'Kêu gọi hợp tác',
};

export default function CollaboratorLayoutTab({ settings, disabled = false, onChange }: Props) {
  const isVisible = (section: string) => {
    if (section === 'hero') return settings.showHero;
    if (section === 'collaborators') return settings.showCollaborators;
    if (section === 'cta') return settings.showCta;
    return true;
  };

  const toggleSection = (section: string) => {
    const visible = !isVisible(section);

    if (section === 'hero') onChange({ showHero: visible });
    if (section === 'collaborators') {
      onChange({ showCollaborators: visible });
    }
    if (section === 'cta') onChange({ showCta: visible });
  };

  const moveSection = (section: string, direction: 'up' | 'down') => {
    const order = [...settings.sectionOrder];
    const currentIndex = order.indexOf(section);

    const nextIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;

    if (currentIndex < 0 || nextIndex < 0 || nextIndex >= order.length) {
      return;
    }

    [order[currentIndex], order[nextIndex]] = [order[nextIndex], order[currentIndex]];

    onChange({ sectionOrder: order });
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-surface p-5">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-text">Cấu hình khu vực hiển thị</h3>
          <p className="mt-1 text-xs text-text-secondary">
            Bật/tắt và thay đổi thứ tự các khu vực trên trang đối tác.
          </p>
        </div>

        <div className="space-y-2">
          {settings.sectionOrder.map((section, index) => {
            const visible = isVisible(section);

            return (
              <div
                key={section}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-secondary p-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-text">
                    {SECTION_LABELS[section] ?? section}
                  </p>
                  <p className="mt-0.5 text-xs text-text-secondary">
                    {visible ? 'Đang hiển thị' : 'Đang ẩn'}
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    title="Di chuyển lên"
                    disabled={disabled || index === 0}
                    onClick={() => moveSection(section, 'up')}
                    className="rounded-lg p-2 text-text-secondary hover:bg-hover disabled:opacity-40"
                  >
                    <ArrowUp size={16} />
                  </button>

                  <button
                    type="button"
                    title="Di chuyển xuống"
                    disabled={disabled || index === settings.sectionOrder.length - 1}
                    onClick={() => moveSection(section, 'down')}
                    className="rounded-lg p-2 text-text-secondary hover:bg-hover disabled:opacity-40"
                  >
                    <ArrowDown size={16} />
                  </button>

                  <button
                    type="button"
                    disabled={disabled}
                    title={visible ? 'Ẩn khu vực' : 'Hiện khu vực'}
                    onClick={() => toggleSection(section)}
                    className="rounded-lg p-2 text-text-secondary hover:bg-hover disabled:opacity-40"
                  >
                    {visible ? <Eye size={16} /> : <EyeOff size={16} />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
