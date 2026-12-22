'use client';

import { useState } from 'react';

import { useLocalizedNavigate as useNavigate } from '@/components/navigation/LocalizedLink';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import type { ResPostListDTO } from '@/types/post.type';

import PostDeleteDialog from './components/PostDeleteDialog';
import PostTable from './components/PostTable';
import PostToolbar from './components/PostToolbar';
import { usePostList } from './hooks/usePostList';
import { usePostPermissions } from './hooks/usePostPermissions';

export default function Posts() {
  const navigate = useNavigate();
  const {
    permissions,
    loading: permissionsLoading,
    error: permissionsError,
  } = usePostPermissions();
  const postList = usePostList(!permissionsLoading && !permissionsError && permissions.view);
  const [pendingAction, setPendingAction] = useState<{
    post: ResPostListDTO;
    status: 'DRAFT' | 'PENDING' | 'PUBLISHED' | 'UNPUBLISHED';
  } | null>(null);
  const [withdrawReason, setWithdrawReason] = useState('');
  const [withdrawReasonError, setWithdrawReasonError] = useState('');

  const confirmStatusChange = async () => {
    if (!pendingAction) return;
    if (pendingAction.status === 'DRAFT' && !withdrawReason.trim()) {
      setWithdrawReasonError('Vui lòng nhập lý do rút bài.');
      return;
    }
    const changed = await postList.changePostStatus(
      pendingAction.post,
      pendingAction.status,
      pendingAction.status === 'DRAFT' ? withdrawReason.trim() : undefined
    );
    if (changed) setPendingAction(null);
  };

  const statusConfirmation =
    pendingAction?.status === 'DRAFT'
      ? 'Bài viết sẽ được rút khỏi hàng chờ kiểm duyệt và chuyển về Nháp.'
      : pendingAction?.status === 'PENDING'
        ? 'Gửi bài viết này đi kiểm duyệt?'
        : pendingAction?.status === 'PUBLISHED'
          ? 'Bài viết sẽ hiển thị công khai sau khi xuất bản.'
          : 'Bài viết sẽ ngừng hiển thị công khai.';

  return (
    <div className="relative p-6" style={{ color: 'var(--text)' }}>
      {(permissionsLoading || permissionsError) && (
        <div
          role={permissionsError ? 'alert' : 'status'}
          className="mb-4 rounded-xl p-4 text-sm"
          style={{
            background: permissionsError ? 'var(--error-light)' : 'var(--surface)',
            color: permissionsError ? 'var(--error)' : 'var(--text-secondary)',
          }}
        >
          {permissionsError || 'Đang xác minh quyền truy cập...'}
        </div>
      )}
      {postList.errorMessage && (
        <div
          role="alert"
          className="
            mb-4 flex
            justify-between
            gap-4
            rounded-xl
            p-4
            text-sm
          "
          style={{
            background: 'var(--error-light)',
            color: 'var(--error)',
          }}
        >
          <span>{postList.errorMessage}</span>

          <button
            className="
              shrink-0
              font-medium
              underline
              transition-opacity
              hover:opacity-80
            "
            onClick={postList.fetchPosts}
          >
            Tải lại
          </button>
        </div>
      )}

      <PostToolbar
        total={postList.total}
        search={postList.search}
        status={postList.status}
        categoryId={postList.categoryId}
        authorName={postList.authorName}
        fromDate={postList.fromDate}
        toDate={postList.toDate}
        categories={postList.categories}
        canCreate={!permissionsLoading && !permissionsError && permissions.create}
        onCreate={() => navigate('/admin/bai-viet/tao-moi')}
        onSearchChange={postList.setSearchFilter}
        onStatusChange={postList.setStatusFilter}
        onCategoryChange={postList.setCategoryFilter}
        onAuthorChange={postList.setAuthorFilter}
        onDateChange={postList.setDateFilters}
      />

      {permissions.view && !permissionsError ? (
        <PostTable
          posts={postList.posts}
          loading={postList.loading}
          busy={postList.busy}
          page={postList.page}
          pageSize={postList.pageSize}
          total={postList.total}
          totalPages={postList.totalPages}
          permissions={permissions}
          onPageChange={postList.setPage}
          onView={(post) => navigate(`/admin/bai-viet/sua/${post.id}`)}
          onEdit={(post) => navigate(`/admin/bai-viet/sua/${post.id}`)}
          onDelete={postList.setDeletePost}
          onAction={(post, status) => {
            setPendingAction({ post, status });
            setWithdrawReason('');
            setWithdrawReasonError('');
          }}
        />
      ) : !permissionsLoading && !permissionsError ? (
        <div
          role="alert"
          className="rounded-xl border p-6 text-sm"
          style={{ borderColor: 'var(--border)' }}
        >
          Bạn không có quyền xem danh sách bài viết.
        </div>
      ) : null}

      <PostDeleteDialog
        post={postList.deletePost}
        busy={postList.busy}
        onCancel={() => postList.setDeletePost(null)}
        onConfirm={postList.deleteSelectedPost}
      />
      <ConfirmDialog
        open={Boolean(pendingAction)}
        onClose={() => setPendingAction(null)}
        onConfirm={confirmStatusChange}
        loading={postList.busy}
        title={
          pendingAction?.status === 'DRAFT'
            ? 'Rút bài viết về Nháp'
            : pendingAction?.status === 'PENDING'
              ? 'Gửi duyệt bài viết'
              : pendingAction?.status === 'PUBLISHED'
                ? 'Xuất bản bài viết'
                : 'Ngừng xuất bản bài viết'
        }
        confirmText="Xác nhận"
      >
        {pendingAction && (
          <>
            <p>
              {statusConfirmation} <strong>{pendingAction.post.title}</strong>
            </p>
            {pendingAction.status === 'DRAFT' && (
              <label className="mt-4 block text-sm">
                <span className="mb-1 block font-medium">Lý do rút bài viết</span>
                <textarea
                  value={withdrawReason}
                  onChange={(event) => {
                    setWithdrawReason(event.target.value);
                    if (event.target.value.trim()) setWithdrawReasonError('');
                  }}
                  rows={3}
                  maxLength={5000}
                  className="w-full rounded-lg border p-3 outline-none focus:border-[var(--primary)]"
                  style={{
                    background: 'var(--surface)',
                    borderColor: 'var(--border)',
                    color: 'var(--text)',
                  }}
                  aria-label="Lý do rút bài viết"
                  aria-invalid={Boolean(withdrawReasonError)}
                />
                {withdrawReasonError && (
                  <span className="mt-1 block text-xs text-error">{withdrawReasonError}</span>
                )}
              </label>
            )}
          </>
        )}
      </ConfirmDialog>
    </div>
  );
}
