import { ConfirmDialog } from '@/components/ui';
import type { ResPostListDTO } from '@/types/post.type';

interface PostDeleteDialogProps {
  post: ResPostListDTO | null;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
}

export default function PostDeleteDialog({
  post,
  busy,
  onCancel,
  onConfirm,
}: PostDeleteDialogProps) {
  return (
    <ConfirmDialog
      open={post !== null}
      onClose={onCancel}
      onConfirm={onConfirm}
      title="Xóa bài viết?"
      message={
        post
          ? `Bạn có chắc chắn muốn xóa bài viết “${post.title}”?`
          : ''
      }
      confirmText={busy ? 'Đang xóa...' : 'Đồng ý'}
      cancelText="Hủy bỏ"
      danger
      loading={busy}
    />
  );
}
