'use client';

import {
  ChevronDown,
  Download,
  Eye,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileUp,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import Button, { type ButtonVariant } from '@/components/ui/Button';
import { useToast } from '@/components/ui';
import { LIST_BUTTON_STYLES } from './button-colors';

export type ListExportFormat = 'excel' | 'word' | 'pdf' | 'csv' | 'image';

export type ListExportHandlers = Partial<Record<ListExportFormat, () => void>>;

export const LIST_EXPORT_FORMATS: Array<{
  key: ListExportFormat;
  label: string;
  icon: LucideIcon;
}> = [
  { key: 'excel', label: 'Excel (.xls)', icon: FileSpreadsheet },
  { key: 'word', label: 'Word (.docx)', icon: FileText },
  { key: 'pdf', label: 'PDF (.pdf)', icon: FileText },
  { key: 'csv', label: 'CSV (.csv)', icon: FileSpreadsheet },
  { key: 'image', label: 'Ảnh (.png)', icon: FileImage },
];

export interface ListExtraAction {
  key: string;
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  disabled?: boolean;
  disabledReason?: string;
  variant?: ButtonVariant;
  style?: CSSProperties;
}

export interface ListActionBarProps {
  selectedCount: number;
  onCreate?: () => void;
  onView?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onImport?: () => void;
  onExport?: () => void;
  showImport?: boolean;
  showExport?: boolean;
  exportHandlers?: ListExportHandlers;
  canCreate?: boolean;
  canView?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  deleteLabel?: string;
  busy?: boolean;
  busyLabel?: string;
  extraActions?: ListExtraAction[];
}

export function ListActionBar({
  selectedCount,
  onCreate,
  onView,
  onEdit,
  onDelete,
  onImport,
  onExport,
  showImport = true,
  showExport = true,
  exportHandlers,
  canCreate = true,
  canView = true,
  canEdit = true,
  canDelete = true,
  deleteLabel = 'Xóa',
  busy = false,
  busyLabel = 'Đang xử lý...',
  extraActions = [],
}: ListActionBarProps) {
  const toast = useToast();
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  const singleSelection = selectedCount === 1;
  const hasSelection = selectedCount > 0;

  useEffect(() => {
    if (busy) {
      setExportMenuOpen(false);
    }
  }, [busy]);

  useEffect(() => {
    if (!exportMenuOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
        setExportMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setExportMenuOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [exportMenuOpen]);

  function guardBusy(): boolean {
    if (busy) {
      toast.warning(`${busyLabel} Vui lòng đợi hoàn tất trước khi gửi thêm thao tác.`);
      return true;
    }
    return false;
  }

  function handleExportFormat(format: ListExportFormat, label: string) {
    setExportMenuOpen(false);
    if (guardBusy()) return;
    const handler = exportHandlers?.[format];
    if (handler) {
      handler();
      return;
    }
    if (!exportHandlers && onExport) {
      onExport();
      return;
    }
    toast.warning(`Trang này chưa hỗ trợ xuất định dạng ${label}.`);
  }

  function handleCreate() {
    if (guardBusy()) return;
    if (!canCreate) {
      toast.warning(
        'Không thể tạo mới tại mục hiện tại. Vui lòng chọn đúng danh sách hoặc kiểm tra quyền thao tác.'
      );
      return;
    }
    onCreate?.();
  }

  function handleView() {
    if (guardBusy()) return;
    if (!singleSelection) {
      toast.warning('Vui lòng chọn đúng một mục để xem chi tiết.');
      return;
    }
    if (!canView) {
      toast.warning(
        'Không thể xem chi tiết mục này. Vui lòng chọn mục hợp lệ hoặc kiểm tra quyền thao tác.'
      );
      return;
    }
    onView?.();
  }

  function handleEdit() {
    if (guardBusy()) return;
    if (!singleSelection) {
      toast.warning('Vui lòng chọn đúng một mục để chỉnh sửa.');
      return;
    }
    if (!canEdit) {
      toast.warning(
        'Không thể chỉnh sửa mục này. Vui lòng chọn mục hợp lệ hoặc kiểm tra quyền thao tác.'
      );
      return;
    }
    onEdit?.();
  }

  function handleDelete() {
    if (guardBusy()) return;
    if (!hasSelection) {
      toast.warning('Vui lòng chọn ít nhất một mục để xóa.');
      return;
    }
    if (!canDelete) {
      toast.warning(
        'Không thể xóa mục đã chọn. Vui lòng chọn mục hợp lệ hoặc kiểm tra quyền thao tác.'
      );
      return;
    }
    onDelete?.();
  }

  return (
    <div
      className="flex w-full flex-wrap items-center justify-between gap-2"
      aria-busy={busy || undefined}
    >
      <div className="flex flex-wrap items-center justify-start gap-1">
        {onCreate && (
          <Button
            size="compact"
            disabled={busy}
            onClick={handleCreate}
            style={LIST_BUTTON_STYLES.success}
            className="hover:brightness-90"
          >
            <Plus className="h-3.5 w-3.5" />
            Tạo mới
          </Button>
        )}

        {onView && (
          <Button
            size="compact"
            disabled={busy}
            onClick={handleView}
            style={LIST_BUTTON_STYLES.info}
            className="hover:brightness-90"
          >
            <Eye className="h-3.5 w-3.5" />
            Chi tiết
          </Button>
        )}

        {onEdit && (
          <Button
            size="compact"
            disabled={busy}
            onClick={handleEdit}
            style={LIST_BUTTON_STYLES.warning}
            className="hover:brightness-90"
          >
            <Pencil className="h-3.5 w-3.5" />
            Chỉnh sửa
          </Button>
        )}

        {onDelete && (
          <Button
            variant="danger"
            size="compact"
            disabled={busy}
            onClick={handleDelete}
            aria-label={`${deleteLabel} ${selectedCount} mục đã chọn`}
            style={LIST_BUTTON_STYLES.danger}
            className="hover:brightness-90"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {deleteLabel}
          </Button>
        )}

        {extraActions.map(
          ({
            key,
            label,
            icon: Icon,
            onClick,
            disabled,
            disabledReason,
            variant = 'outline',
            style,
          }) => (
            <Button
              key={key}
              variant={variant}
              size="compact"
              disabled={busy}
              onClick={() => {
                if (guardBusy()) return;
                if (disabled) {
                  toast.warning(
                    disabledReason ??
                      'Thao tác này hiện chưa thể thực hiện. Vui lòng kiểm tra lựa chọn và thử lại.'
                  );
                  return;
                }
                onClick();
              }}
              style={style}
              className="hover:brightness-90"
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </Button>
          )
        )}
      </div>

      {(busy || showImport || showExport) && (
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          {busy && (
            <span
              role="status"
              aria-live="polite"
              className="inline-flex items-center gap-1.5 px-2 text-xs font-medium text-text-muted"
            >
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              {busyLabel}
            </span>
          )}
          {showImport && (
            <Button
              variant="primary"
              size="compact"
              disabled={busy}
              onClick={() => {
                if (guardBusy()) return;
                if (onImport) {
                  onImport();
                } else {
                  toast.warning('Chức năng nhập dữ liệu chưa được cấu hình. Vui lòng thử lại sau.');
                }
              }}
              title={onImport ? 'Nhập dữ liệu' : 'Chưa cấu hình chức năng nhập dữ liệu'}
              style={LIST_BUTTON_STYLES.primary}
              className="hover:brightness-90"
            >
              <FileUp className="h-3.5 w-3.5" />
              Nhập
            </Button>
          )}

          {showExport && (
            <div ref={exportMenuRef} className="relative">
              <Button
                variant="primary"
                size="compact"
                disabled={busy}
                aria-haspopup="menu"
                aria-expanded={exportMenuOpen}
                onClick={() => {
                  if (guardBusy()) return;
                  setExportMenuOpen((open) => !open);
                }}
                title="Chọn định dạng xuất dữ liệu"
                style={LIST_BUTTON_STYLES.info}
                className="hover:brightness-90"
              >
                <Download className="h-3.5 w-3.5" />
                Xuất
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${exportMenuOpen ? 'rotate-180' : ''}`}
                />
              </Button>

              {exportMenuOpen && (
                <div
                  role="menu"
                  aria-label="Chọn định dạng tệp để xuất"
                  className="absolute right-0 top-full z-30 mt-1.5 w-48 overflow-hidden rounded-lg border border-border bg-surface py-1 shadow-lg"
                >
                  {LIST_EXPORT_FORMATS.map(({ key, label, icon: FormatIcon }) => {
                    const supported = Boolean(
                      exportHandlers?.[key] || (!exportHandlers && onExport)
                    );
                    return (
                      <button
                        key={key}
                        type="button"
                        role="menuitem"
                        onClick={() => handleExportFormat(key, label)}
                        title={supported ? `Xuất ${label}` : `Trang này chưa hỗ trợ xuất ${label}`}
                        className={`flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm transition-colors hover:bg-hover ${
                          supported ? 'text-text' : 'text-text-muted'
                        }`}
                      >
                        <FormatIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">{label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
