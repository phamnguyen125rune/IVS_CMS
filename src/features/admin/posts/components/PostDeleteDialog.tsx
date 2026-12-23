import ConfirmDialog from '@/components/ui/ConfirmDialog';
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
      open={Boolean(post)}
      onClose={onCancel}
      onConfirm={onConfirm}
      loading={busy}
      danger
      title="Xóa bài viết?"
      confirmText="Xóa"
    >
      Bạn có chắc chắn muốn xóa bài viết <strong>{post?.title}</strong>?
    </ConfirmDialog>
  );
}
