'use client';

import { CheckCircle, Globe, XCircle } from 'lucide-react';

import {
  ListActionBar,
  ListDataGrid,
  ListPage,
  ListPagination,
  ListSearchFilters,
  ListTabs,
  type ListDataGridColumn,
  type ListExtraAction,
  type ListSearchField,
} from '@/components/admin/list-management';
import { LIST_BUTTON_STYLES } from '@/components/admin/list-management/button-colors';
import { useAdminPageHeader } from '@/components/layout/admin/AdminPageHeaderContext';
import { formatPostDateTime } from '@/features/posts/shared/utils/post-view';
import type { ResPostListDTO } from '@/types/post.type';

import { POST_STATUS_CONFIG } from '../posts/post.constants';
import PostApprovalActionModals from './components/PostApprovalActionModals';
import PostApprovalPreviewModal from './components/PostApprovalPreviewModal';
import { usePostApproval } from './hooks/usePostApproval';
import {
  REVIEW_ACTION_LABEL,
  REVIEW_TABS,
  reviewerName,
} from './postApproval.constants';

const FILTER_FIELDS: ListSearchField[] = [
  {
    name: 'keyword',
    label: 'Từ khóa',
    type: 'text',
    placeholder: 'Tìm tiêu đề, slug hoặc tóm tắt...',
  },
];

export default function PostApproval() {
  const approval = usePostApproval();

  useAdminPageHeader({
    title: 'Quản lý kiểm duyệt',
    description: `${approval.total.toLocaleString('vi-VN')} bài viết phù hợp · trạng thái bài viết và kết quả kiểm duyệt được hiển thị riêng.`,
  });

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
      header: 'Tiêu đề',
      align: 'left',
      className: 'min-w-[220px]',
      render: (post) => (
        <div className="min-w-0">
          <div className="truncate font-medium text-text" title={post.title}>
            {post.title}
          </div>
          <div className="mt-0.5 truncate text-xs text-text-muted" title={post.slug}>
            {post.slug}
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Danh mục',
      align: 'left',
      className: 'w-36',
      render: (post) => (
        <span className="block truncate text-text-secondary">{post.category?.name || '—'}</span>
      ),
    },
    {
      key: 'author',
      header: 'Tác giả',
      align: 'left',
      className: 'w-32',
      render: (post) => (
        <span className="block truncate text-text-secondary">{post.author?.name || '—'}</span>
      ),
    },
    {
      key: 'reviewResult',
      header: 'Kết quả kiểm duyệt',
      align: 'center',
      className: 'w-36',
      nowrap: true,
      render: (post) => {
        const latest = post.latestReview;
        return latest ? (
          <span className="text-text-secondary">{REVIEW_ACTION_LABEL[latest.action]}</span>
        ) : (
          <span className="text-text-muted">Chưa có</span>
        );
      },
    },
    {
      key: 'postStatus',
      header: 'Trạng thái bài viết',
      align: 'center',
      className: 'w-36',
      nowrap: true,
      render: (post) => (
        <span className="text-text-secondary">{POST_STATUS_CONFIG[post.status].label}</span>
      ),
    },
    {
      key: 'reviewer',
      header: 'Người kiểm duyệt / Thời gian',
      align: 'left',
      className: 'w-44',
      render: (post) => {
        const latest = post.latestReview;
        return (
          <div className="text-text-secondary">
            <span className="block truncate">
              {latest?.action === 'PENDING'
                ? `Người gửi: ${reviewerName(latest)}`
                : reviewerName(latest)}
            </span>
            <span className="mt-0.5 block text-xs text-text-muted">
              {latest?.createdAt ? formatPostDateTime(latest.createdAt) : '—'}
            </span>
          </div>
        );
      },
    },
    {
      key: 'comment',
      header: 'Ghi chú / Lý do',
      align: 'left',
      className: 'min-w-[160px]',
      render: (post) => (
        <span
          className="block truncate text-text-secondary"
          title={post.latestReview?.comment || ''}
        >
          {post.latestReview?.comment || '—'}
        </span>
      ),
    },
  ];

  const extraActions: ListExtraAction[] = [
    {
      key: 'approve',
      label: 'Duyệt',
      icon: CheckCircle,
      onClick: () => {
        if (approval.validateActionSelection('approve')) {
          void approval.approvePosts(approval.selectedPosts, false);
        }
      },
      variant: 'primary',
      style: LIST_BUTTON_STYLES.success,
    },
    {
      key: 'approve-publish',
      label: 'Duyệt & xuất bản',
      icon: Globe,
      onClick: () => {
        if (approval.validateActionSelection('approve-publish')) {
          approval.setPublishTargets(approval.selectedPosts);
        }
      },
      variant: 'primary',
      style: LIST_BUTTON_STYLES.primary,
    },
    {
      key: 'reject',
      label: 'Từ chối',
      icon: XCircle,
      onClick: () => {
        if (approval.validateActionSelection('reject')) {
          approval.startReject(approval.selectedPosts);
        }
      },
      variant: 'primary',
      style: LIST_BUTTON_STYLES.danger,
    },
  ];

  return (
    <ListPage>
      <div className="flex w-full justify-end">
        <ListActionBar
          selectedCount={approval.validSelectedIds.length}
          onView={() => void approval.openPreview(approval.selectedPosts[0])}
          canView={
            approval.permissionsReady &&
            approval.permissions.reviewView &&
            approval.selectedPosts.length === 1
          }
          extraActions={extraActions}
        />
      </div>

      {(approval.permissionsLoading || approval.permissionsError) && (
        <div
          role={approval.permissionsError ? 'alert' : 'status'}
          className={`rounded-md border px-4 py-3 text-sm ${
            approval.permissionsError
              ? 'border-error-light bg-error-light text-error'
              : 'border-border bg-surface text-text-secondary'
          }`}
        >
          {approval.permissionsError || 'Đang xác minh quyền truy cập...'}
        </div>
      )}

      {approval.error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-error-light bg-error-light px-4 py-3 text-sm text-error"
        >
          <span>{approval.error}</span>
          <button
            type="button"
            className="shrink-0 font-semibold underline transition-opacity hover:opacity-80"
            onClick={() => void approval.fetchPosts()}
          >
            Tải lại
          </button>
        </div>
      )}

      <ListSearchFilters
        fields={FILTER_FIELDS}
        values={approval.filterValues}
        tabs={
          <ListTabs
            label="Lọc theo kết quả kiểm duyệt"
            activeTab={approval.activeTab}
            onChange={approval.handleTabChange}
            tabs={REVIEW_TABS}
          />
        }
        onChange={(name, value) =>
          approval.setFilterValues((current) => ({ ...current, [name]: value }))
        }
        onSearch={approval.applySearch}
        onReset={approval.resetFilters}
        collapsed={approval.searchCollapsed}
        onToggleCollapsed={() => approval.setSearchCollapsed((collapsed) => !collapsed)}
        compactFieldName="keyword"
        compactPlaceholder="Tìm tiêu đề, slug hoặc tóm tắt..."
      />

      {approval.permissions.reviewView && !approval.permissionsError ? (
        <>
          <ListDataGrid
            rows={approval.posts}
            columns={columns}
            rowKey={(post) => post.id}
            loading={approval.loading}
            emptyText="Không có bài viết phù hợp."
            startIndex={(approval.page - 1) * approval.pageSize}
            selectedRowKeys={approval.validSelectedIds}
            minWidth="1220px"
            onToggleRow={(postId) => approval.toggleRow(Number(postId))}
            onTogglePage={approval.togglePageSelection}
          />

          <ListPagination
            totalItems={approval.total}
            page={approval.page}
            pageSize={approval.pageSize}
            totalPages={Math.max(1, approval.totalPages)}
            onPageSizeChange={approval.changePageSize}
            onPageChange={approval.changePage}
          />
        </>
      ) : approval.permissionsReady ? (
        <div
          role="alert"
          className="rounded-md border border-border bg-surface p-6 text-sm text-text-secondary"
        >
          Bạn không có quyền xem danh sách kiểm duyệt.
        </div>
      ) : null}

      <PostApprovalPreviewModal
        open={approval.openModal === 'preview'}
        loading={approval.detailLoading}
        busy={approval.busy}
        post={approval.previewPost}
        reviewHistory={approval.reviewHistory}
        activeTab={approval.activeTab}
        canViewHistory={approval.permissions.reviewView}
        canReview={approval.permissions.reviewCreate}
        canPublish={approval.permissions.update}
        canReject={approval.previewCanReject}
        onClose={approval.closePreview}
        onApprove={async (post) => {
          const ok = await approval.approvePosts([post], false);
          if (ok) approval.closePreview();
        }}
        onApproveAndPublish={(post) => {
          approval.setOpenModal(null);
          approval.setPublishTargets([post]);
        }}
        onReject={(post) => approval.startReject([post])}
      />

      <PostApprovalActionModals
        activeTab={approval.activeTab}
        busy={approval.busy}
        rejectOpen={approval.openModal === 'reject'}
        rejectTargets={approval.rejectTargets}
        rejectComment={approval.rejectComment}
        rejectError={approval.rejectError}
        onRejectCommentChange={(value) => {
          approval.setRejectComment(value);
          if (value.trim()) approval.setRejectError('');
        }}
        onCloseReject={approval.closeReject}
        onSubmitReject={approval.submitReject}
        publishTargets={approval.publishTargets}
        onClosePublish={() => approval.setPublishTargets(null)}
        onConfirmPublish={async () => {
          if (!approval.publishTargets) return;
          const ok = await approval.approvePosts(approval.publishTargets, true);
          if (ok) approval.setPublishTargets(null);
        }}
      />
    </ListPage>
  );
}
