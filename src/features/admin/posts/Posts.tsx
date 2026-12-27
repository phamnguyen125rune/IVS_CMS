/* eslint-disable @next/next/no-img-element */
'use client';

import { useState } from 'react';
import { EyeOff, Globe, Image as ImageIcon, RotateCcw, Send } from 'lucide-react';

import {
  ListActionBar,
  ListDataGrid,
  ListPage,
  ListPagination,
  ListSearchFilters,
  type ListDataGridColumn,
  type ListExtraAction,
  type ListSearchField,
} from '@/components/admin/list-management';
import { LIST_BUTTON_STYLES } from '@/components/admin/list-management/button-colors';
import { useAdminPageHeader } from '@/components/layout/admin/AdminPageHeaderContext';
import { useLocalizedNavigate as useNavigate } from '@/components/navigation/LocalizedLink';
import { Badge, ConfirmDialog, Textarea, useToast, type BadgeVariant } from '@/components/ui';
import { formatPostDate, formatPostTime } from '@/features/posts/shared/utils/post-view';
import type { PostStatus, ResPostListDTO } from '@/types/post.type';

import { type PostStatusAction, usePostList } from './hooks/usePostList';
import { usePostPermissions } from './hooks/usePostPermissions';
import { POST_STATUS_CONFIG, POST_STATUS_OPTIONS } from './post.constants';

const EDITABLE_STATUSES: PostStatus[] = ['DRAFT', 'REJECTED', 'UNPUBLISHED'];

const STATUS_BADGE_VARIANTS: Record<PostStatus, BadgeVariant> = {
  DRAFT: 'default',
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'error',
  PUBLISHED: 'primary',
  UNPUBLISHED: 'warning',
  DELETED: 'error',
};

const ACTION_ALLOWED_STATUSES: Record<PostStatusAction, PostStatus[]> = {
  PENDING: ['DRAFT', 'REJECTED', 'UNPUBLISHED'],
  DRAFT: ['PENDING'],
  PUBLISHED: ['APPROVED'],
  UNPUBLISHED: ['PUBLISHED'],
};

export default function Posts() {
  const navigate = useNavigate();
  const toast = useToast();
  const {
    permissions,
    loading: permissionsLoading,
    error: permissionsError,
  } = usePostPermissions();
  const canQueryPosts = !permissionsLoading && !permissionsError && permissions.view;
  const postList = usePostList(canQueryPosts);

  const [selectedPostIds, setSelectedPostIds] = useState<number[]>([]);
  const [searchCollapsed, setSearchCollapsed] = useState(true);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<{
    postIds: number[];
    posts: ResPostListDTO[];
    status: PostStatusAction;
  } | null>(null);
  const [withdrawReason, setWithdrawReason] = useState('');
  const [withdrawReasonError, setWithdrawReasonError] = useState('');

  useAdminPageHeader({
    title: 'Quản lý bài viết',
    description: `${postList.total.toLocaleString('vi-VN')} bài viết phù hợp bộ lọc`,
  });

  const visiblePostIds = new Set(postList.posts.map((item) => item.id));
  const validSelectedIds = selectedPostIds.filter((id) => visiblePostIds.has(id));
  const selectedPosts = postList.posts.filter((item) => validSelectedIds.includes(item.id));
  const permissionsReady = !permissionsLoading && !permissionsError;

  const columns: ListDataGridColumn<ResPostListDTO>[] = [
    {
      key: 'index',
      header: 'STT',
      align: 'center',
      className: 'w-14',
      render: (_post, index) => (
        <span className="font-medium text-text-secondary">{index + 1}</span>
      ),
    },
    {
      key: 'title',
      header: 'Bài viết',
      align: 'left',
      className: 'w-[24%] min-w-[240px]',
      render: (post) => (
        <div className="flex min-w-0 items-center gap-3">
          {post.featuredMedia ? (
            <img
              src={post.featuredMedia}
              alt=""
              className="h-11 w-11 shrink-0 rounded-lg border border-border object-cover"
            />
          ) : (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-tertiary text-text-muted">
              <ImageIcon size={18} aria-hidden="true" />
            </div>
          )}

          <div className="min-w-0">
            <div className="truncate font-semibold text-text" title={post.title}>
              {post.title}
            </div>
            <div className="mt-0.5 truncate text-xs text-text-muted" title={post.slug}>
              {post.slug}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Danh mục',
      align: 'left',
      className: 'w-[10%] min-w-[110px]',
      render: (post) => (
        <span className="inline-flex max-w-full truncate rounded-full border border-border bg-surface-tertiary px-2.5 py-1 text-xs font-medium text-text-secondary">
          {post.category?.name || 'Chung'}
        </span>
      ),
    },
    {
      key: 'author',
      header: 'Tác giả',
      align: 'left',
      className: 'w-[9%] min-w-[100px]',
      render: (post) => (
        <span
          className="block truncate text-xs font-medium text-text-secondary"
          title={post.author?.name || 'System'}
        >
          {post.author?.name || 'System'}
        </span>
      ),
    },
    {
      key: 'reviewNote',
      header: 'Ghi chú người kiểm duyệt',
      align: 'left',
      className: 'w-[12%] min-w-[150px]',
      render: (post) => (
        <span
          className={`block truncate text-xs ${
            post.status === 'REJECTED' ? 'text-error' : 'text-text-muted'
          }`}
          title={post.latestReview?.comment || undefined}
        >
          {post.latestReview?.comment || '—'}
        </span>
      ),
    },
    {
      key: 'withdrawReason',
      header: 'Lý do rút bài viết',
      align: 'left',
      className: 'w-[12%] min-w-[140px]',
      render: (post) => (
        <span
          className="block truncate text-xs text-text-secondary"
          title={post.withdrawReason || undefined}
        >
          {post.withdrawReason || '—'}
        </span>
      ),
    },
    {
      key: 'approvedBy',
      header: 'Người phê duyệt',
      align: 'left',
      className: 'w-[9%] min-w-[110px]',
      render: (post) => (
        <span
          className="block truncate text-xs text-text-secondary"
          title={post.approvedBy?.name || undefined}
        >
          {post.approvedBy?.name || '—'}
        </span>
      ),
    },
    {
      key: 'time',
      header: 'Thời gian',
      align: 'left',
      className: 'w-[13%] min-w-[155px]',
      nowrap: true,
      render: (post) => (
        <div className="text-xs">
          <span
            className={
              post.publishedAt ? 'font-semibold text-text-secondary' : 'italic text-text-muted'
            }
          >
            {post.publishedAt ? `Xuất bản: ${formatPostDate(post.publishedAt)}` : 'Chưa xuất bản'}
          </span>
          <span className="mt-0.5 block text-[11px] text-text-muted">
            Tạo: {post.createdAt ? formatPostDate(post.createdAt) : '---'}
          </span>
          <span className="mt-0.5 block text-[11px] text-text-muted">
            Cập nhật:{' '}
            {post.updatedAt
              ? `${formatPostDate(post.updatedAt)} ${formatPostTime(post.updatedAt)}`
              : '---'}
          </span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      align: 'center',
      className: 'w-[10%] min-w-[120px]',
      nowrap: true,
      render: (post) => {
        const statusConfig = POST_STATUS_CONFIG[post.status];
        return <Badge variant={STATUS_BADGE_VARIANTS[post.status]}>{statusConfig.label}</Badge>;
      },
    },
  ];

  const filterFields: ListSearchField[] = [
    {
      name: 'keyword',
      label: 'Từ khóa',
      type: 'text',
      placeholder: 'Tìm theo tiêu đề, slug hoặc tóm tắt...',
    },
    {
      name: 'categoryId',
      label: 'Danh mục',
      type: 'select',
      options: [
        { value: '', label: 'Tất cả danh mục' },
        ...postList.categories.map((category) => ({
          value: String(category.categoryId),
          label: category.categoryName,
        })),
      ],
    },
    {
      name: 'authorName',
      label: 'Tác giả',
      type: 'text',
      placeholder: 'Nhập tên tác giả',
    },
    {
      name: 'status',
      label: 'Trạng thái',
      type: 'select',
      options: POST_STATUS_OPTIONS.map((option) => ({
        value: option.value,
        label: option.label,
      })),
    },
    {
      name: 'fromDate',
      label: 'Từ ngày',
      type: 'date',
      max: postList.filterValues.toDate || undefined,
    },
    {
      name: 'toDate',
      label: 'Đến ngày',
      type: 'date',
      min: postList.filterValues.fromDate || undefined,
    },
  ];

  function clearSelection() {
    setSelectedPostIds([]);
  }

  function togglePageSelection(checked: boolean) {
    setSelectedPostIds(checked ? postList.posts.map((item) => item.id) : []);
  }

  function requestStatusAction(status: PostStatusAction) {
    if (!permissionsReady) {
      toast.warning(permissionsError || 'Đang xác minh quyền truy cập. Vui lòng đợi.');
      return;
    }

    if (!permissions.update) {
      toast.warning('Bạn không có quyền cập nhật trạng thái bài viết.');
      return;
    }

    if (postList.busy) {
      toast.warning('Đang xử lý thao tác khác. Vui lòng đợi hoàn tất.');
      return;
    }

    if (selectedPosts.length === 0) {
      toast.warning('Vui lòng chọn ít nhất một bài viết trong danh sách hiện tại.');
      return;
    }

    const allowedStatuses = ACTION_ALLOWED_STATUSES[status];
    const hasInvalidStatus = selectedPosts.some((post) => !allowedStatuses.includes(post.status));
    if (hasInvalidStatus) {
      toast.warning(getInvalidStatusMessage(status));
      return;
    }

    setWithdrawReason('');
    setWithdrawReasonError('');
    setPendingAction({
      postIds: selectedPosts.map((post) => post.id),
      posts: selectedPosts,
      status,
    });
  }

  async function confirmStatusChange() {
    if (!pendingAction) return;
    if (pendingAction.status === 'DRAFT' && !withdrawReason.trim()) {
      setWithdrawReasonError('Vui lòng nhập lý do rút bài.');
      return;
    }

    const result = await postList.changePostsStatus(
      pendingAction.postIds,
      pendingAction.status,
      pendingAction.status === 'DRAFT' ? withdrawReason.trim() : undefined
    );
    if (!result) return;

    setSelectedPostIds((current) =>
      current.filter((id) => visiblePostIds.has(id) && !result.succeededIds.includes(id))
    );
    setPendingAction(null);
  }

  async function confirmBulkDelete() {
    const result = await postList.deleteSelectedPosts(validSelectedIds);
    if (!result) return;

    setSelectedPostIds((current) =>
      current.filter((id) => visiblePostIds.has(id) && !result.succeededIds.includes(id))
    );
    setBulkDeleteOpen(false);
  }

  const extraActions: ListExtraAction[] = [
    {
      key: 'submit-review',
      label: 'Gửi duyệt',
      icon: Send,
      onClick: () => requestStatusAction('PENDING'),
      variant: 'primary',
      style: LIST_BUTTON_STYLES.primary,
    },
    {
      key: 'withdraw',
      label: 'Rút bài về Nháp',
      icon: RotateCcw,
      onClick: () => requestStatusAction('DRAFT'),
      variant: 'primary',
      style: LIST_BUTTON_STYLES.warningLight,
    },
    {
      key: 'publish',
      label: 'Xuất bản',
      icon: Globe,
      onClick: () => requestStatusAction('PUBLISHED'),
      variant: 'primary',
      style: LIST_BUTTON_STYLES.success,
    },
    {
      key: 'unpublish',
      label: 'Ngừng xuất bản',
      icon: EyeOff,
      onClick: () => requestStatusAction('UNPUBLISHED'),
      variant: 'primary',
      style: LIST_BUTTON_STYLES.warning,
    },
  ];

  const statusConfirmContent = pendingAction
    ? getStatusConfirmContent(pendingAction.status, pendingAction.posts.length)
    : null;

  return (
    <ListPage>
      <div className="flex w-full justify-end">
        <ListActionBar
          selectedCount={validSelectedIds.length}
          onCreate={() => navigate('/admin/bai-viet/tao-moi')}
          onView={() => navigate(`/admin/bai-viet/sua/${selectedPosts[0].id}`)}
          onEdit={() => navigate(`/admin/bai-viet/sua/${selectedPosts[0].id}`)}
          onDelete={() => setBulkDeleteOpen(true)}
          canCreate={permissionsReady && permissions.create}
          canView={permissionsReady && permissions.view && selectedPosts.length === 1}
          canEdit={
            permissionsReady &&
            permissions.update &&
            selectedPosts.length === 1 &&
            EDITABLE_STATUSES.includes(selectedPosts[0].status)
          }
          canDelete={
            permissionsReady &&
            permissions.delete &&
            selectedPosts.length > 0 &&
            selectedPosts.every((post) => EDITABLE_STATUSES.includes(post.status))
          }
          extraActions={extraActions}
        />
      </div>

      {(permissionsLoading || permissionsError) && (
        <div
          role={permissionsError ? 'alert' : 'status'}
          className={`rounded-md border px-4 py-3 text-sm ${
            permissionsError
              ? 'border-error-light bg-error-light text-error'
              : 'border-border bg-surface text-text-secondary'
          }`}
        >
          {permissionsError || 'Đang xác minh quyền truy cập...'}
        </div>
      )}

      {postList.errorMessage && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-error-light bg-error-light px-4 py-3 text-sm text-error"
        >
          <span>{postList.errorMessage}</span>
          <button
            type="button"
            className="shrink-0 font-semibold underline transition-opacity hover:opacity-80"
            onClick={postList.fetchPosts}
          >
            Tải lại
          </button>
        </div>
      )}

      <ListSearchFilters
        fields={filterFields}
        values={postList.filterValues}
        onChange={postList.updateFilter}
        onSearch={() => {
          clearSelection();
          postList.submitSearch();
        }}
        onReset={() => {
          clearSelection();
          postList.resetFilters();
        }}
        collapsed={searchCollapsed}
        onToggleCollapsed={() => setSearchCollapsed((collapsed) => !collapsed)}
        compactFieldName="keyword"
        compactPlaceholder="Tìm theo tiêu đề, slug hoặc tóm tắt..."
      />

      {permissions.view && !permissionsError ? (
        <>
          <ListDataGrid
            rows={postList.posts}
            columns={columns}
            rowKey={(post) => post.id}
            loading={postList.loading}
            emptyText="Không tìm thấy bài viết nào phù hợp."
            startIndex={(postList.page - 1) * postList.pageSize}
            selectedRowKeys={validSelectedIds}
            minWidth="1280px"
            onToggleRow={(postId) => {
              const id = Number(postId);
              setSelectedPostIds((current) => {
                const active = current.filter((item) => visiblePostIds.has(item));
                return active.includes(id) ? active.filter((item) => item !== id) : [...active, id];
              });
            }}
            onTogglePage={togglePageSelection}
          />

          <ListPagination
            totalItems={postList.total}
            page={postList.page}
            pageSize={postList.pageSize}
            totalPages={Math.max(1, postList.totalPages)}
            onPageSizeChange={(nextSize) => {
              clearSelection();
              postList.setPageSize(nextSize);
            }}
            onPageChange={(nextPage) => {
              clearSelection();
              postList.setPage(nextPage);
            }}
          />
        </>
      ) : permissionsReady ? (
        <div
          role="alert"
          className="rounded-md border border-border bg-surface p-6 text-sm text-text-secondary"
        >
          Bạn không có quyền xem danh sách bài viết.
        </div>
      ) : null}

      {bulkDeleteOpen && (
        <ConfirmDialog
          open
          onClose={() => setBulkDeleteOpen(false)}
          onConfirm={confirmBulkDelete}
          title="Xóa bài viết"
          message={`Bạn có chắc chắn muốn xóa ${selectedPosts.length} bài viết đã chọn?`}
          confirmText="Xác nhận xóa"
          cancelText="Hủy"
          danger
          loading={postList.busy}
          buttonSize="compact"
          cancelButtonStyle={LIST_BUTTON_STYLES.secondary}
          confirmButtonStyle={LIST_BUTTON_STYLES.danger}
        />
      )}

      {pendingAction && statusConfirmContent && (
        <ConfirmDialog
          open
          onClose={() => setPendingAction(null)}
          onConfirm={confirmStatusChange}
          loading={postList.busy}
          title={statusConfirmContent.title}
          confirmText={statusConfirmContent.confirmText}
          cancelText="Hủy"
          buttonSize="compact"
          cancelButtonStyle={LIST_BUTTON_STYLES.secondary}
          confirmButtonStyle={statusConfirmContent.confirmButtonStyle}
        >
          <p>{statusConfirmContent.message}</p>
          {pendingAction.posts.length === 1 && (
            <p className="mt-1 font-semibold text-text">{pendingAction.posts[0].title}</p>
          )}
          {pendingAction.status === 'DRAFT' && (
            <div className="mt-4">
              <Textarea
                label="Lý do rút bài viết"
                value={withdrawReason}
                onChange={(event) => {
                  setWithdrawReason(event.target.value);
                  if (event.target.value.trim()) setWithdrawReasonError('');
                }}
                rows={3}
                maxLength={5000}
                error={withdrawReasonError || undefined}
                aria-label="Lý do rút bài viết"
                required
              />
            </div>
          )}
        </ConfirmDialog>
      )}
    </ListPage>
  );
}

function getInvalidStatusMessage(status: PostStatusAction) {
  if (status === 'PENDING') {
    return 'Chỉ có thể gửi duyệt các bài viết ở trạng thái Bản nháp, Bị từ chối hoặc Ngừng xuất bản.';
  }
  if (status === 'DRAFT') {
    return 'Chỉ có thể rút về Nháp các bài viết đang ở trạng thái Chờ duyệt.';
  }
  if (status === 'PUBLISHED') {
    return 'Chỉ có thể xuất bản các bài viết đang ở trạng thái Đã duyệt.';
  }
  return 'Chỉ có thể ngừng xuất bản các bài viết đang ở trạng thái Đã xuất bản.';
}

function getStatusConfirmContent(status: PostStatusAction, count: number) {
  if (status === 'DRAFT') {
    return {
      title: 'Rút bài viết về Nháp',
      message: `${count} bài viết đã chọn sẽ được rút khỏi hàng chờ kiểm duyệt và chuyển về Nháp.`,
      confirmText: 'Rút về Nháp',
      confirmButtonStyle: LIST_BUTTON_STYLES.warningLight,
    };
  }
  if (status === 'PENDING') {
    return {
      title: 'Gửi duyệt bài viết',
      message: `Gửi ${count} bài viết đã chọn đi kiểm duyệt?`,
      confirmText: 'Gửi duyệt',
      confirmButtonStyle: LIST_BUTTON_STYLES.primary,
    };
  }
  if (status === 'PUBLISHED') {
    return {
      title: 'Xuất bản bài viết',
      message: `${count} bài viết đã chọn sẽ hiển thị công khai sau khi xuất bản.`,
      confirmText: 'Xuất bản',
      confirmButtonStyle: LIST_BUTTON_STYLES.success,
    };
  }
  return {
    title: 'Ngừng xuất bản bài viết',
    message: `${count} bài viết đã chọn sẽ ngừng hiển thị công khai.`,
    confirmText: 'Ngừng xuất bản',
    confirmButtonStyle: LIST_BUTTON_STYLES.warning,
  };
}
