'use client';

import { useLocalizedNavigate as useNavigate } from '@/components/navigation/LocalizedLink';
import { ConfirmDialog } from '@/components/ui';

import PostDeleteDialog from './components/PostDeleteDialog';
import PostTable from './components/PostTable';
import PostToolbar from './components/PostToolbar';
import { usePostList } from './hooks/usePostList';

export default function Posts() {
  const navigate = useNavigate();
  const postList = usePostList();

  return (
    <div className="relative p-6" style={{ color: 'var(--text)' }}>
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
        categories={postList.categories}
        onCreate={() => navigate('/admin/bai-viet/tao-moi')}
        onSearchChange={postList.setSearchFilter}
        onStatusChange={postList.setStatusFilter}
        onCategoryChange={postList.setCategoryFilter}
      />

      <PostTable
        posts={postList.posts}
        loading={postList.loading}
        busy={postList.busy}
        page={postList.page}
        pageSize={postList.pageSize}
        total={postList.total}
        totalPages={postList.totalPages}
        onPageChange={postList.setPage}
        onEdit={(post) => navigate(`/admin/bai-viet/sua/${post.id}`)}
        onDelete={postList.setDeletePost}
        onAction={postList.changePostStatus}
      />

      <PostDeleteDialog
        post={postList.deletePost}
        busy={postList.busy}
        onCancel={() => postList.setDeletePost(null)}
        onConfirm={postList.deleteSelectedPost}
      />
      <ConfirmDialog
        open={postList.pendingStatusChange !== null}
        onClose={() => postList.setPendingStatusChange(null)}
        onConfirm={postList.confirmStatusChange}
        title="Xác nhận thay đổi trạng thái?"
        message={
          postList.pendingStatusChange
            ? postList.pendingStatusChange.action === 'PENDING'
              ? `Gửi bài viết “${postList.pendingStatusChange.post.title}” đi kiểm duyệt?`
              : postList.pendingStatusChange.action === 'PUBLISHED'
                ? `Xuất bản bài viết “${postList.pendingStatusChange.post.title}”?`
                : `Ngừng xuất bản bài viết “${postList.pendingStatusChange.post.title}”?`
            : ''
        }
        confirmText={postList.busy ? 'Đang xử lý...' : 'Đồng ý'}
        cancelText="Hủy bỏ"
        danger={postList.pendingStatusChange?.action === 'UNPUBLISHED'}
        loading={postList.busy}
      />
    </div>
  );
}
