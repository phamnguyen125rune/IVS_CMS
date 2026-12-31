'use client';

import { Users } from 'lucide-react';

import type { CollaboratorSettings } from '../CollaboratorPreview';

interface Props {
  settings: CollaboratorSettings;
  visibleCount: number;
  disabled?: boolean;
  onChange: (patch: Partial<CollaboratorSettings>) => void;
}

export default function CollaboratorListTab({
  settings,
  visibleCount,
  disabled = false,
  onChange,
}: Props) {
  return (
    <div className="space-y-4">
      <div className="space-y-4 rounded-2xl border border-border bg-surface p-5">
        <div>
          <h3 className="text-sm font-semibold text-text">Cấu hình danh sách đối tác</h3>
          <p className="mt-1 text-xs text-text-secondary">
            Thiết lập cách hiển thị danh sách đối tác trên trang khách hàng.
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-border bg-surface-secondary p-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-light text-primary">
            <Users size={20} />
          </div>

          <div>
            <p className="text-sm font-semibold text-text">{visibleCount} đối tác</p>
            <p className="text-xs text-text-secondary">Đang bật hiển thị</p>
          </div>
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-text-secondary">Số công ty mỗi dòng</span>

          <select
            value={settings.columnsPerRow}
            disabled={disabled}
            onChange={(e) => onChange({ columnsPerRow: Number(e.target.value) })}
            className="w-full rounded-lg border border-border bg-surface-secondary px-3 py-2 text-sm text-text outline-none focus:border-primary disabled:opacity-50"
          >
            {[2, 3, 4, 5, 6].map((value) => (
              <option key={value} value={value}>
                {value} công ty
              </option>
            ))}
          </select>
        </label>

        <p className="text-xs leading-relaxed text-text-muted">
          Chỉ những đối tác đang bật hiển thị mới xuất hiện trên trang khách hàng. Bạn có thể quản
          lý trạng thái hiển thị trong tab Danh sách.
        </p>
      </div>
    </div>
  );
}
