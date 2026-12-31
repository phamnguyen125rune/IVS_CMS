'use client';

import { Plus, Trash2 } from 'lucide-react';
import {
  ClientPageEmptyState,
  ClientPageSectionCard,
  LIST_BUTTON_STYLES,
} from '@/components/admin/client-page-management';
import { Button, Input, Select } from '@/components/ui';
import ReorderButtons from '@/components/shared/ReorderButtons';
import { createItemId } from '@/features/projects/project.constants';
import type { ProjectResultItem, ProjectResultsTheme, ProjectSettings } from '@/types/project.type';

interface ResultsTabProps {
  settings: ProjectSettings;
  items: ProjectResultItem[];
  disabled?: boolean;
  onPatchSettings: (patch: Partial<ProjectSettings>) => void;
  onChange: (items: ProjectResultItem[]) => void;
}

export default function ResultsTab({
  settings,
  items,
  disabled = false,
  onPatchSettings,
  onChange,
}: ResultsTabProps) {
  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  };

  return (
    <div className="space-y-3">
      <ClientPageSectionCard title="Cấu hình khối Kết quả nổi bật">
        <Input
          label="Tiêu đề khối"
          value={settings.resultsTitle || ''}
          disabled={disabled}
          onChange={(e) => onPatchSettings({ resultsTitle: e.target.value })}
          placeholder="Kết quả nổi bật đạt được"
        />
        <div className="grid grid-cols-2 gap-3">
          <Select
            label="Số cột"
            value={String(settings.resultsColumns || 4)}
            disabled={disabled}
            onChange={(e) =>
              onPatchSettings({ resultsColumns: Number(e.target.value) as 2 | 3 | 4 })
            }
            options={[
              { value: '2', label: '2 cột' },
              { value: '3', label: '3 cột' },
              { value: '4', label: '4 cột' },
            ]}
          />
          <Select
            label="Chủ đề màu nền"
            value={settings.resultsTheme || 'dark'}
            disabled={disabled}
            onChange={(e) =>
              onPatchSettings({ resultsTheme: e.target.value as ProjectResultsTheme })
            }
            options={[
              { value: 'dark', label: 'Tối sang trọng (Slate Dark)' },
              { value: 'primary', label: 'Màu thương hiệu (Primary)' },
              { value: 'surface', label: 'Sáng (Surface Card)' },
            ]}
          />
        </div>
      </ClientPageSectionCard>

      <ClientPageSectionCard
        title={`Danh sách chỉ số (${items.length})`}
        actions={
          !disabled ? (
            <Button
              size="compact"
              style={LIST_BUTTON_STYLES.primary}
              onClick={() =>
                onChange([
                  ...items,
                  { id: createItemId('res'), metric: '', label: '', isActive: true },
                ])
              }
            >
              <Plus size={14} /> Thêm chỉ số
            </Button>
          ) : undefined
        }
      >
        {items.length === 0 ? (
          <ClientPageEmptyState message='Chưa có chỉ số kết quả nào. Bấm "Thêm chỉ số" để bắt đầu.' />
        ) : (
          <div className="space-y-2">
            {items.map((item, idx) => (
              <div
                key={item.id}
                className="flex flex-col gap-2 rounded-lg border border-border bg-background p-3 sm:flex-row sm:items-end"
              >
                <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-3">
                  <Input
                    label="Chỉ số"
                    placeholder="VD: +180%"
                    value={item.metric}
                    disabled={disabled}
                    onChange={(e) =>
                      onChange(
                        items.map((r, i) => (i === idx ? { ...r, metric: e.target.value } : r))
                      )
                    }
                  />
                  <div className="sm:col-span-2">
                    <Input
                      label="Mô tả ngắn"
                      placeholder="VD: Tăng trưởng doanh số YOY"
                      value={item.label}
                      disabled={disabled}
                      onChange={(e) =>
                        onChange(
                          items.map((r, i) => (i === idx ? { ...r, label: e.target.value } : r))
                        )
                      }
                    />
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <ReorderButtons
                    index={idx}
                    total={items.length}
                    disabled={disabled}
                    onMove={move}
                  />
                  {!disabled && (
                    <button
                      type="button"
                      onClick={() => onChange(items.filter((_, i) => i !== idx))}
                      className="rounded-md border border-border bg-surface p-1.5 text-error hover:bg-error-light"
                      title="Xóa chỉ số"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </ClientPageSectionCard>
    </div>
  );
}
