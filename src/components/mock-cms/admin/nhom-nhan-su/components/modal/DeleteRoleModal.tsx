import { ConfirmDialog } from '@/components/ui';
import { RolePermissions } from '@/types';

interface DeleteRoleModalProps {
  role: RolePermissions | null;
  saving: boolean;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
}

export default function DeleteRoleModal({
  role,
  saving,
  onCancel,
  onConfirm,
}: DeleteRoleModalProps) {
  return (
    <ConfirmDialog
      open={role !== null}
      onClose={onCancel}
      onConfirm={onConfirm}
      title="Xóa role?"
      message={role ? `Bạn có chắc chắn muốn xóa role “${role.roleName}”?` : ''}
      confirmText={saving ? 'Đang xóa...' : 'Đồng ý'}
      cancelText="Hủy bỏ"
      danger
      loading={saving}
    />
  );
}
