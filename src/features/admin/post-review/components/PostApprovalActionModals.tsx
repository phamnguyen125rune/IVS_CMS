import { Button, ConfirmDialog, Modal, Textarea } from '@/components/ui';
import { LIST_BUTTON_STYLES } from '@/components/admin/list-management/button-colors';
import type { ResPostDTO, ResPostListDTO } from '@/types/post.type';

import type { ReviewTab } from '../postApproval.constants';

interface PostApprovalActionModalsProps {
  activeTab: ReviewTab;
  busy: boolean;
  rejectOpen: boolean;
  rejectTargets: Array<ResPostListDTO | ResPostDTO>;
  rejectComment: string;
  rejectError: string;
  onRejectCommentChange: (value: string) => void;
  onCloseReject: () => void;
  onSubmitReject: () => Promise<void>;
  publishTargets: ResPostListDTO[] | null;
  onClosePublish: () => void;
  onConfirmPublish: () => Promise<void>;
}

export default function PostApprovalActionModals({
  activeTab,
  busy,
  rejectOpen,
  rejectTargets,
  rejectComment,
  rejectError,
  onRejectCommentChange,
  onCloseReject,
  onSubmitReject,
  publishTargets,
  onClosePublish,
  onConfirmPublish,
}: PostApprovalActionModalsProps) {
  return (
    <>
      <Modal
        open={rejectOpen}
        onClose={onCloseReject}
        title="Từ chối bài viết"
        description={
          rejectTargets.length === 1
            ? `Bài viết: ${rejectTargets[0].title}`
            : `Đang chọn ${rejectTargets.length} bài viết`
        }
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              size="compact"
              onClick={onCloseReject}
              disabled={busy}
            >
              Hủy
            </Button>
            <Button
              type="button"
              variant="danger"
              size="compact"
              loading={busy}
              onClick={() => void onSubmitReject()}
              style={LIST_BUTTON_STYLES.danger}
              className="hover:brightness-90"
            >
              Từ chối
            </Button>
          </>
        }
      >
        {activeTab === 'APPROVED' && rejectTargets.some((item) => item.status === 'APPROVED') && (
          <p className="mb-3 rounded-lg bg-warning-light p-3 text-sm text-warning">
            Lượt từ chối này sẽ được ghi mới vào lịch sử kiểm duyệt và đưa bài viết về trạng thái
            REJECTED.
          </p>
        )}
        <Textarea
          label="Lý do từ chối"
          value={rejectComment}
          onChange={(event) => onRejectCommentChange(event.target.value)}
          rows={5}
          required
          error={rejectError || undefined}
        />
      </Modal>

      <ConfirmDialog
        open={Boolean(publishTargets)}
        onClose={onClosePublish}
        onConfirm={onConfirmPublish}
        loading={busy}
        title="Duyệt và xuất bản ngay?"
        confirmText="Duyệt & xuất bản"
        cancelText="Hủy"
        buttonSize="compact"
        cancelButtonStyle={LIST_BUTTON_STYLES.secondary}
        confirmButtonStyle={LIST_BUTTON_STYLES.primary}
      >
        {publishTargets && (
          <p>
            {publishTargets.length === 1 ? (
              <>
                Bài viết <strong>{publishTargets[0].title}</strong> sẽ được đăng công khai ngay sau
                khi xác nhận.
              </>
            ) : (
              <>
                <strong>{publishTargets.length} bài viết</strong> đã chọn sẽ được duyệt và đăng công
                khai ngay sau khi xác nhận.
              </>
            )}
          </p>
        )}
      </ConfirmDialog>
    </>
  );
}
