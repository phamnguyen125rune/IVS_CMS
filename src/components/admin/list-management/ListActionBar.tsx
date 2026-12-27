'use client';

import { Download, Eye, FileUp, Pencil, Plus, Trash2, type LucideIcon } from 'lucide-react';
import type { CSSProperties } from 'react';
import Button, { type ButtonVariant } from '@/components/ui/Button';
import { useToast } from '@/components/ui';
import { LIST_BUTTON_STYLES } from './button-colors';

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
  canCreate?: boolean;
  canView?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  deleteLabel?: string;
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
  canCreate = true,
  canView = true,
  canEdit = true,
  canDelete = true,
  deleteLabel = 'Xóa',
  extraActions = [],
}: ListActionBarProps) {
  const toast = useToast();
  const singleSelection = selectedCount === 1;
  const hasSelection = selectedCount > 0;

  function handleCreate() {
    if (!canCreate) {
      toast.warning(
        'Không thể tạo mới tại mục hiện tại. Vui lòng chọn đúng danh sách hoặc kiểm tra quyền thao tác.'
      );
      return;
    }
    onCreate?.();
  }

  function handleView() {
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
    <div className="flex w-full flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center justify-start gap-1">
        {onCreate && (
          <Button
            size="compact"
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
              onClick={() => {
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

      <div className="flex flex-wrap items-center justify-end gap-1">
        <Button
          variant="primary"
          size="compact"
          onClick={() =>
            onImport
              ? onImport()
              : toast.warning('Chức năng nhập dữ liệu chưa được cấu hình. Vui lòng thử lại sau.')
          }
          title={onImport ? 'Nhập dữ liệu' : 'Chưa cấu hình chức năng nhập dữ liệu'}
          style={LIST_BUTTON_STYLES.primary}
          className="hover:brightness-90"
        >
          <FileUp className="h-3.5 w-3.5" />
          Nhập
        </Button>
        <Button
          variant="primary"
          size="compact"
          onClick={() =>
            onExport
              ? onExport()
              : toast.warning('Chức năng xuất dữ liệu chưa được cấu hình. Vui lòng thử lại sau.')
          }
          title={onExport ? 'Xuất dữ liệu' : 'Chưa cấu hình chức năng xuất dữ liệu'}
          style={LIST_BUTTON_STYLES.info}
          className="hover:brightness-90"
        >
          <Download className="h-3.5 w-3.5" />
          Xuất
        </Button>
      </div>
    </div>
  );
}
