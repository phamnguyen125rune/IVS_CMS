import { ConfirmDialog } from '@/components/ui';

interface UserConfirmModalProps {
  title: string;
  description: string;
  actionLabel: string;
  tone: 'danger' | 'success' | 'primary';
  saving: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
}

export default function UserConfirmModal({
  title,
  description,
  actionLabel,
  tone,
  saving,
  onClose,
  onConfirm,
}: UserConfirmModalProps) {
  return (
    <ConfirmDialog
      open
      onClose={onClose}
      onConfirm={onConfirm}
      title={title}
      message={description}
      confirmText={saving ? 'Đang xử lý...' : actionLabel}
      cancelText="Hủy bỏ"
      danger={tone === 'danger'}
      loading={saving}
    />
  );
}
