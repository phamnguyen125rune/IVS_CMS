'use client';

import { RotateCcw, Save } from 'lucide-react';
import { LIST_BUTTON_STYLES } from '@/components/admin/list-management/button-colors';
import { Button } from '@/components/ui/Button';

export interface ClientPageSaveBarProps {
  visible: boolean;
  saving?: boolean;
  message?: string;
  discardLabel?: string;
  saveLabel?: string;
  savingLabel?: string;
  onDiscard: () => void;
  onSave: () => void;
}

/**
 * Thanh Lưu / Hủy cố định ở cuối màn hình khi biểu mẫu Trang khách có thay đổi chưa lưu.
 * Thiết kế phẳng (rounded-lg, viền border-primary), nút compact đồng bộ với theme quản lý danh sách.
 */
export function ClientPageSaveBar({
  visible,
  saving = false,
  message = 'Có thay đổi chưa lưu',
  discardLabel = 'Hủy',
  saveLabel = 'Lưu',
  savingLabel = 'Đang lưu...',
  onDiscard,
  onSave,
}: ClientPageSaveBarProps) {
  if (!visible) return null;

  return (
    <div className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2">
      <div
        role="region"
        aria-label="Xác nhận lưu thay đổi"
        className="flex flex-col justify-between gap-2.5 rounded-lg border border-primary bg-surface px-4 py-2.5 sm:flex-row sm:items-center"
      >
        <div className="text-sm font-medium text-text">{message}</div>
        <div className="flex shrink-0 items-center justify-end gap-2">
          <Button
            variant="primary"
            size="compact"
            disabled={saving}
            style={LIST_BUTTON_STYLES.secondary}
            onClick={onDiscard}
          >
            <RotateCcw size={14} aria-hidden="true" />
            {discardLabel}
          </Button>
          <Button
            variant="primary"
            size="compact"
            loading={saving}
            style={LIST_BUTTON_STYLES.success}
            onClick={onSave}
          >
            {!saving && <Save size={14} aria-hidden="true" />}
            {saving ? savingLabel : saveLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
