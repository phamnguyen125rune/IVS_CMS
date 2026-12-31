'use client';

import { Plus, Trash2 } from 'lucide-react';
import {
  ClientPageEmptyState,
  ClientPageSectionCard,
  LIST_BUTTON_STYLES,
} from '@/components/admin/client-page-management';
import { Button, Input } from '@/components/ui';
import ReorderButtons from '@/components/shared/ReorderButtons';
import { createItemId } from '@/features/projects/project.constants';
import type { ProjectBulletItem } from '@/types/project.type';

interface ChallengeSolutionTabProps {
  challengesTitle: string;
  challenges: ProjectBulletItem[];
  solutionsTitle: string;
  solutions: ProjectBulletItem[];
  disabled?: boolean;
  onChangeChallengesTitle: (val: string) => void;
  onChangeChallenges: (items: ProjectBulletItem[]) => void;
  onChangeSolutionsTitle: (val: string) => void;
  onChangeSolutions: (items: ProjectBulletItem[]) => void;
}

function BulletEditor({
  title,
  onTitleChange,
  items,
  onChange,
  prefix,
  placeholder,
  disabled,
}: {
  title: string;
  onTitleChange: (val: string) => void;
  items: ProjectBulletItem[];
  onChange: (items: ProjectBulletItem[]) => void;
  prefix: string;
  placeholder: string;
  disabled: boolean;
}) {
  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  };

  return (
    <ClientPageSectionCard title="Nội dung thẻ">
      <Input
        label="Tiêu đề thẻ"
        value={title}
        disabled={disabled}
        onChange={(e) => onTitleChange(e.target.value)}
      />

      <div className="flex items-center justify-between pt-1">
        <span className="text-xs font-semibold text-text-muted">Danh sách ý ({items.length})</span>
        {!disabled && (
          <Button
            size="compact"
            style={LIST_BUTTON_STYLES.primary}
            onClick={() =>
              onChange([...items, { id: createItemId(prefix), text: '', isActive: true }])
            }
          >
            <Plus size={14} /> Thêm ý
          </Button>
        )}
      </div>

      {items.length === 0 ? (
        <ClientPageEmptyState message="Chưa có mục nào." />
      ) : (
        <div className="space-y-2">
          {items.map((item, idx) => (
            <div
              key={item.id}
              className="flex items-center gap-2 rounded-lg border border-border bg-background p-2.5"
            >
              <input
                type="text"
                value={item.text}
                disabled={disabled}
                placeholder={placeholder}
                onChange={(e) =>
                  onChange(items.map((x, i) => (i === idx ? { ...x, text: e.target.value } : x)))
                }
                className="flex-1 rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-text outline-none focus:border-primary disabled:opacity-60"
              />
              <ReorderButtons index={idx} total={items.length} disabled={disabled} onMove={move} />
              {!disabled && (
                <button
                  type="button"
                  onClick={() => onChange(items.filter((_, i) => i !== idx))}
                  className="rounded-md border border-border bg-surface p-1.5 text-error hover:bg-error-light"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </ClientPageSectionCard>
  );
}

export default function ChallengeSolutionTab({
  challengesTitle,
  challenges,
  solutionsTitle,
  solutions,
  disabled = false,
  onChangeChallengesTitle,
  onChangeChallenges,
  onChangeSolutionsTitle,
  onChangeSolutions,
}: ChallengeSolutionTabProps) {
  return (
    <div className="space-y-4">
      <BulletEditor
        title={challengesTitle}
        onTitleChange={onChangeChallengesTitle}
        items={challenges}
        onChange={onChangeChallenges}
        prefix="chl"
        placeholder="Mô tả thách thức..."
        disabled={disabled}
      />
      <BulletEditor
        title={solutionsTitle}
        onTitleChange={onChangeSolutionsTitle}
        items={solutions}
        onChange={onChangeSolutions}
        prefix="sol"
        placeholder="Mô tả giải pháp áp dụng..."
        disabled={disabled}
      />
    </div>
  );
}
