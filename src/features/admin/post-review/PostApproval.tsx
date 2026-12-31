/* eslint-disable @next/next/no-img-element */
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle, Globe, XCircle } from 'lucide-react';

import {
  getDefaultDateRange,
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
import {
  Badge,
  Button,
  ConfirmDialog,
  Modal,
  Skeleton,
  SkeletonGroup,
  Textarea,
  useToast,
  type BadgeVariant,
} from '@/components/ui';
import { formatPostDateTime } from '@/features/posts/shared/utils/post-view';
import { categoryService } from '@/services/category.service';
import { postService } from '@/services/post.service';
import type { PostCategory } from '@/types/category.type';
import type {
  PostReviewAction,
  ResPostDTO,
  ResPostListDTO,
  ResPostReviewDTO,
} from '@/types/post.type';
import { sanitizeHtmlContent } from '@/utils/sanitize';

import { usePostPermissions } from '../posts/hooks/usePostPermissions';
import { POST_STATUS_CONFIG } from '../posts/post.constants';

type ReviewFilterStatus = 'ALL' | Extract<PostReviewAction, 'PENDING' | 'APPROVED' | 'REJECTED'>;
type OpenModal = 'preview' | 'reject' | null;

const BULK_REVIEW_CONCURRENCY = 10;

const REVIEW_STATUS_OPTIONS: Array<{ value: ReviewFilterStatus; label: string }> = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'PENDING', label: 'Chờ duyệt' },
  { value: 'APPROVED', label: 'Đã duyệt' },
  { value: 'REJECTED', label: 'Từ chối' },
];

const REVIEW_ACTION_LABEL: Record<PostReviewAction, string> = {
  PENDING: 'Chờ duyệt',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Từ chối',
};

const REVIEW_BADGE_VARIANTS: Record<PostReviewAction, BadgeVariant> = {
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'error',
};

function reviewerName(review?: ResPostReviewDTO | null) {
  return review?.reviewerName || review?.reviewer?.fullName || '—';
}

function createEmptyFilters() {
  const { fromDate, toDate } = getDefaultDateRange();
  return {
    title: '',
    reviewStatus: 'ALL',
    categoryId: '',
    authorName: '',
    fromDate,
    toDate,
  };
}

export default function PostApproval() {
  const toast = useToast();
  const requestId = useRef(0);
  const {
    permissions,
    loading: permissionsLoading,
    error: permissionsError,
  } = usePostPermissions();
  const [posts, setPosts] = useState<ResPostListDTO[]>([]);
  const [categories, setCategories] = useState<PostCategory[]>([]);
  const [filterValues, setFilterValues] = useState<Record<string, string>>(createEmptyFilters);
  const [appliedFilters, setAppliedFilters] = useState<Record<string, string>>(createEmptyFilters);
  const activeReviewStatus = (appliedFilters.reviewStatus || 'ALL') as ReviewFilterStatus;
  const [searchCollapsed, setSearchCollapsed] = useState(true);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const [openModal, setOpenModal] = useState<OpenModal>(null);
  const [previewPost, setPreviewPost] = useState<ResPostListDTO | ResPostDTO | null>(null);
  const [reviewHistory, setReviewHistory] = useState<ResPostReviewDTO[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [rejectTargets, setRejectTargets] = useState<Array<ResPostListDTO | ResPostDTO>>([]);
  const [rejectComment, setRejectComment] = useState('');
  const [rejectError, setRejectError] = useState('');
  const [publishTargets, setPublishTargets] = useState<ResPostListDTO[] | null>(null);

  const permissionsReady = !permissionsLoading && !permissionsError;
  const visibleIds = new Set(posts.map((item) => item.id));
  const validSelectedIds = selectedIds.filter((id) => visibleIds.has(id));
  const selectedPosts = posts.filter((item) => validSelectedIds.includes(item.id));

  useAdminPageHeader({
    title: 'Quản lý kiểm duyệt',
    description: `${total.toLocaleString('vi-VN')} bài viết phù hợp · trạng thái bài viết và kết quả kiểm duyệt được hiển thị riêng.`,
  });

  const fetchPosts = useCallback(async () => {
    if (permissionsLoading || permissionsError || !permissions.reviewView) {
      setLoading(false);
      return;
    }
    const currentRequest = ++requestId.current;
    setLoading(true);
    setError('');
    try {
      const response = await postService.getPosts(
        {
          ...(activeReviewStatus === 'ALL'
            ? { reviewAction: 'ALL' }
            : activeReviewStatus === 'PENDING'
              ? { status: 'PENDING' }
              : { reviewAction: activeReviewStatus }),
          title: (appliedFilters.title ?? '').trim() || undefined,
          categoryId: appliedFilters.categoryId ? Number(appliedFilters.categoryId) : undefined,
          authorName: appliedFilters.authorName.trim() || undefined,
          fromDate: appliedFilters.fromDate || undefined,
          toDate: appliedFilters.toDate || undefined,
        },
        page,
        pageSize
      );
      if (currentRequest !== requestId.current) return;
      const serverPageSize = response.meta?.pageSize;
      if (serverPageSize && serverPageSize > 0 && serverPageSize !== pageSize) {
        setPageSize(serverPageSize);
        setPage(1);
        return;
      }
      const pages = Math.max(1, response.meta?.pages || 1);
      if (page > pages) {
        setPage(pages);
        return;
      }
      setPosts(response.result || []);
      setTotal(response.meta?.total || 0);
      setTotalPages(pages);
    } catch (reason) {
      if (currentRequest !== requestId.current) return;
      setPosts([]);
      setTotal(0);
      setTotalPages(1);
      setError(reason instanceof Error ? reason.message : 'Không thể tải danh sách kiểm duyệt.');
    } finally {
      if (currentRequest === requestId.current) setLoading(false);
    }
  }, [
    activeReviewStatus,
    appliedFilters,
    page,
    pageSize,
    permissions.reviewView,
    permissionsLoading,
    permissionsError,
  ]);

  useEffect(() => {
    void categoryService
      .getAllCategories()
      .then((data) => setCategories(data || []))
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    void fetchPosts();
  }, [fetchPosts]);

  function clearSelection() {
    setSelectedIds([]);
  }

  function togglePageSelection(checked: boolean) {
    setSelectedIds(checked ? posts.map((item) => item.id) : []);
  }

  const openPreview = async (post: ResPostListDTO) => {
    setOpenModal('preview');
    setPreviewPost(post);
    setReviewHistory([]);
    setDetailLoading(true);
    try {
      const [detail, reviews] = await Promise.all([
        postService.getPostById(post.id),
        permissions.reviewView ? postService.getPostReviews(post.id) : Promise.resolve([]),
      ]);
      setPreviewPost(detail);
      setReviewHistory(reviews);
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : 'Không thể tải chi tiết bài viết.');
    } finally {
      setDetailLoading(false);
    }
  };

  async function runBulkReview(
    ids: number[],
    payload: { action: 'APPROVED' | 'REJECTED'; comment: string; publishImmediately?: boolean },
    successLabel: string,
    failLabel: string
  ) {
    const uniqueIds = Array.from(new Set(ids));
    if (uniqueIds.length === 0 || busy) return null;

    setBusy(true);
    try {
      const results: PromiseSettledResult<number>[] = [];
      for (let offset = 0; offset < uniqueIds.length; offset += BULK_REVIEW_CONCURRENCY) {
        const batch = uniqueIds.slice(offset, offset + BULK_REVIEW_CONCURRENCY);
        results.push(
          ...(await Promise.allSettled(
            batch.map(async (id) => {
              await postService.reviewPost(id, payload);
              return id;
            })
          ))
        );
      }

      const succeededIds = results.flatMap((result) =>
        result.status === 'fulfilled' ? [result.value] : []
      );
      const failed = results.length - succeededIds.length;

      if (succeededIds.length > 0) {
        await fetchPosts();
      }

      if (failed === 0) {
        toast.success(`Đã ${successLabel} ${succeededIds.length} bài viết.`);
      } else if (succeededIds.length === 0) {
        toast.error(`Không thể ${failLabel} ${failed} bài viết đã chọn. Vui lòng thử lại.`);
      } else {
        toast.error(
          `Đã ${successLabel} ${succeededIds.length} bài viết; ${failed} bài viết thất bại. Vui lòng kiểm tra và thử lại.`
        );
      }

      return succeededIds;
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : `Không thể ${failLabel} bài viết.`);
      return null;
    } finally {
      setBusy(false);
    }
  }

  const approvePosts = async (targets: Array<ResPostListDTO | ResPostDTO>, publishNow: boolean) => {
    const succeededIds = await runBulkReview(
      targets.map((item) => item.id),
      {
        action: 'APPROVED',
        comment: 'Bài viết đã được duyệt',
        publishImmediately: publishNow,
      },
      publishNow ? 'duyệt và xuất bản' : 'duyệt',
      publishNow ? 'duyệt và xuất bản' : 'duyệt'
    );
    if (!succeededIds) return false;

    setSelectedIds((current) =>
      current.filter((id) => visibleIds.has(id) && !succeededIds.includes(id))
    );
    return true;
  };

  const submitReject = async () => {
    const comment = rejectComment.trim();
    if (rejectTargets.length === 0) return;
    if (!comment) {
      setRejectError('Vui lòng nhập lý do từ chối.');
      return;
    }
    setRejectError('');
    const succeededIds = await runBulkReview(
      rejectTargets.map((item) => item.id),
      { action: 'REJECTED', comment },
      'từ chối',
      'từ chối'
    );
    if (!succeededIds) return;

    setSelectedIds((current) =>
      current.filter((id) => visibleIds.has(id) && !succeededIds.includes(id))
    );
    setOpenModal(null);
    setRejectTargets([]);
    setPreviewPost(null);
    setRejectComment('');
  };

  const startReject = (targets: Array<ResPostListDTO | ResPostDTO>) => {
    setRejectTargets(targets);
    setRejectComment('');
    setRejectError('');
    setOpenModal('reject');
  };

  function validateActionSelection(action: 'approve' | 'approve-publish' | 'reject') {
    if (!permissionsReady) {
      toast.warning(permissionsError || 'Đang xác minh quyền truy cập. Vui lòng đợi.');
      return false;
    }
    if (!permissions.reviewCreate) {
      toast.warning('Bạn không có quyền kiểm duyệt bài viết.');
      return false;
    }
    if (action === 'approve-publish' && !permissions.update) {
      toast.warning('Bạn không có quyền xuất bản bài viết.');
      return false;
    }
    if (busy) {
      toast.warning('Đang xử lý thao tác khác. Vui lòng đợi hoàn tất.');
      return false;
    }
    if (selectedPosts.length === 0) {
      toast.warning('Vui lòng chọn ít nhất một bài viết trong danh sách hiện tại.');
      return false;
    }
    if (action === 'approve' || action === 'approve-publish') {
      if (!selectedPosts.every((post) => post.status === 'PENDING')) {
        toast.warning('Chỉ có thể duyệt các bài viết đang ở trạng thái Chờ duyệt.');
        return false;
      }
      return true;
    }
    const canReject = selectedPosts.every(
      (post) => post.status === 'PENDING' || post.status === 'APPROVED'
    );
    if (!canReject) {
      toast.warning('Chỉ có thể từ chối bài viết đang ở trạng thái Chờ duyệt hoặc Đã duyệt.');
      return false;
    }
    return true;
  }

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
      className: 'w-[460px] min-w-[440px]',
      render: (post) => (
        <div className="min-w-0">
          <div className="whitespace-normal break-words font-medium text-text">{post.title}</div>
          <div className="mt-0.5 whitespace-normal break-words text-xs text-text-muted">
            {post.category?.name || '—'}
          </div>
        </div>
      ),
    },
    {
      key: 'postStatus',
      header: 'Trạng thái bài viết',
      align: 'center',
      className: 'w-36',
      nowrap: true,
      render: (post) => {
        const lifecycle = POST_STATUS_CONFIG[post.status];
        return <span className="text-text-secondary">{lifecycle.label}</span>;
      },
    },
    {
      key: 'author',
      header: 'Tác giả',
      align: 'left',
      className: 'w-36',
      render: (post) => (
        <span className="block truncate text-text-secondary" title={post.author?.name || ''}>
          {post.author?.name || '—'}
        </span>
      ),
    },
    {
      key: 'reviewer',
      header: 'Người kiểm duyệt / Thời gian',
      align: 'left',
      className: 'w-48',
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
      key: 'comment',
      header: 'Ghi chú',
      align: 'left',
      className: 'min-w-[260px]',
      render: (post) => (
        <span className="block whitespace-normal break-words text-text-secondary">
          {post.latestReview?.comment || '—'}
        </span>
      ),
    },
  ];

  const filterFields: ListSearchField[] = [
    {
      name: 'title',
      label: 'Tiêu đề',
      type: 'text',
      placeholder: 'Tìm theo tiêu đề bài viết...',
    },
    {
      name: 'reviewStatus',
      label: 'Trạng thái kiểm duyệt',
      type: 'select',
      options: REVIEW_STATUS_OPTIONS.map((option) => ({
        value: option.value,
        label: option.label,
      })),
    },
    {
      name: 'categoryId',
      label: 'Danh mục',
      type: 'select',
      options: [
        { value: '', label: 'Tất cả danh mục' },
        ...categories.map((category) => ({
          value: String(category.categoryId),
          label: category.categoryName,
        })),
      ],
    },
    {
      name: 'authorName',
      label: 'Tác giả',
      type: 'text',
      placeholder: 'Nhập tên tác giả...',
    },
    {
      name: 'fromDate',
      label: 'Từ ngày',
      type: 'date',
      max: filterValues.toDate || undefined,
    },
    {
      name: 'toDate',
      label: 'Đến ngày',
      type: 'date',
      min: filterValues.fromDate || undefined,
    },
  ];

  const extraActions: ListExtraAction[] = [
    {
      key: 'approve',
      label: 'Duyệt',
      icon: CheckCircle,
      onClick: () => {
        if (validateActionSelection('approve')) {
          void approvePosts(selectedPosts, false);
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
        if (validateActionSelection('approve-publish')) {
          setPublishTargets(selectedPosts);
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
        if (validateActionSelection('reject')) {
          startReject(selectedPosts);
        }
      },
      variant: 'primary',
      style: LIST_BUTTON_STYLES.danger,
    },
  ];

  const previewCanApprove = permissions.reviewCreate && previewPost?.status === 'PENDING';
  const previewCanReject =
    permissions.reviewCreate &&
    (previewPost?.status === 'PENDING' || previewPost?.status === 'APPROVED');

  return (
    <ListPage>
      <div className="flex w-full justify-end">
        <ListActionBar
          selectedCount={validSelectedIds.length}
          busy={busy}
          onView={() => void openPreview(selectedPosts[0])}
          canView={permissionsReady && permissions.reviewView && selectedPosts.length === 1}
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

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-error-light bg-error-light px-4 py-3 text-sm text-error"
        >
          <span>{error}</span>
          <button
            type="button"
            className="shrink-0 font-semibold underline transition-opacity hover:opacity-80"
            onClick={() => void fetchPosts()}
          >
            Tải lại
          </button>
        </div>
      )}

      <ListSearchFilters
        fields={filterFields}
        values={filterValues}
        onChange={(name, value) => setFilterValues((current) => ({ ...current, [name]: value }))}
        onSearch={() => {
          clearSelection();
          setAppliedFilters({ ...filterValues });
          setPage(1);
        }}
        onReset={() => {
          const nextFilters = createEmptyFilters();
          clearSelection();
          setFilterValues(nextFilters);
          setAppliedFilters(nextFilters);
          setPage(1);
        }}
        collapsed={searchCollapsed}
        onToggleCollapsed={() => setSearchCollapsed((collapsed) => !collapsed)}
        compactFieldName="title"
        compactPlaceholder="Tìm theo tiêu đề bài viết..."
      />

      {permissions.reviewView && !permissionsError ? (
        <>
          <ListDataGrid
            rows={posts}
            columns={columns}
            rowKey={(post) => post.id}
            loading={loading}
            emptyText="Không có bài viết phù hợp."
            startIndex={(page - 1) * pageSize}
            selectedRowKeys={validSelectedIds}
            minWidth="1480px"
            onToggleRow={(postId) => {
              const id = Number(postId);
              setSelectedIds((current) => {
                const active = current.filter((item) => visibleIds.has(item));
                return active.includes(id) ? active.filter((item) => item !== id) : [...active, id];
              });
            }}
            onTogglePage={togglePageSelection}
          />

          <ListPagination
            totalItems={total}
            page={page}
            pageSize={pageSize}
            totalPages={Math.max(1, totalPages)}
            onPageSizeChange={(nextSize) => {
              clearSelection();
              setPageSize(nextSize);
              setPage(1);
            }}
            onPageChange={(nextPage) => {
              clearSelection();
              setPage(nextPage);
            }}
          />
        </>
      ) : permissionsReady ? (
        <div
          role="alert"
          className="rounded-md border border-border bg-surface p-6 text-sm text-text-secondary"
        >
          Bạn không có quyền xem danh sách kiểm duyệt.
        </div>
      ) : null}

      <Modal
        open={openModal === 'preview'}
        onClose={() => {
          setOpenModal(null);
          setPreviewPost(null);
        }}
        title="Chi tiết bài viết và lịch sử kiểm duyệt"
        size="xl"
        footer={
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {!detailLoading && previewPost && (previewCanApprove || previewCanReject) && (
                <>
                  {previewCanApprove && (
                    <>
                      <Button
                        type="button"
                        size="compact"
                        loading={busy}
                        onClick={async () => {
                          const ok = await approvePosts([previewPost], false);
                          if (ok) {
                            setOpenModal(null);
                            setPreviewPost(null);
                          }
                        }}
                        style={LIST_BUTTON_STYLES.success}
                        className="hover:brightness-90"
                      >
                        Duyệt bài viết
                      </Button>
                      {permissions.update && (
                        <Button
                          type="button"
                          size="compact"
                          disabled={busy}
                          onClick={() => {
                            setOpenModal(null);
                            setPublishTargets([previewPost as ResPostListDTO]);
                          }}
                          style={LIST_BUTTON_STYLES.primary}
                          className="hover:brightness-90"
                        >
                          Duyệt & xuất bản ngay
                        </Button>
                      )}
                    </>
                  )}
                  {previewCanReject && (
                    <Button
                      type="button"
                      size="compact"
                      variant="danger"
                      disabled={busy}
                      onClick={() => startReject([previewPost])}
                      style={LIST_BUTTON_STYLES.danger}
                      className="hover:brightness-90"
                    >
                      Từ chối bài viết
                    </Button>
                  )}
                </>
              )}
            </div>

            <Button
              type="button"
              variant="outline"
              size="compact"
              onClick={() => {
                setOpenModal(null);
                setPreviewPost(null);
              }}
              className="ml-auto"
            >
              Đóng
            </Button>
          </div>
        }
      >
        {detailLoading ? (
          <PostApprovalDetailSkeleton />
        ) : (
          previewPost && (
            <div className="space-y-6">
              <section>
                <h3 className="text-xl font-bold text-text">{previewPost.title}</h3>
                {'summary' in previewPost && previewPost.summary && (
                  <p className="mt-2 text-sm text-text-secondary">{previewPost.summary}</p>
                )}
                {'mediaList' in previewPost && previewPost.mediaList?.[0]?.filePath && (
                  <img
                    src={previewPost.mediaList[0].filePath}
                    alt=""
                    className="mt-4 max-h-72 w-full rounded-xl object-cover"
                  />
                )}
                <p className="mt-3 text-xs text-text-muted">
                  {previewPost.category?.name || '—'} · {previewPost.author?.name || '—'}
                </p>
                {'tags' in previewPost && previewPost.tags && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {previewPost.tags.map((tag) => (
                      <Badge key={tag.id} size="sm">
                        {tag.name}
                      </Badge>
                    ))}
                  </div>
                )}
                {'content' in previewPost && (
                  <article
                    className="prose mt-5 max-w-none border-t border-border pt-5"
                    dangerouslySetInnerHTML={{
                      __html: sanitizeHtmlContent(previewPost.content || ''),
                    }}
                  />
                )}
              </section>

              {permissions.reviewView && (
                <section>
                  <h3 className="mb-4 font-semibold text-text">Lịch sử kiểm duyệt</h3>
                  {reviewHistory.length ? (
                    <ol className="space-y-4 border-l border-border pl-5">
                      {reviewHistory.map((review) => (
                        <li key={review.reviewId} className="relative">
                          <span
                            className="absolute -left-[25px] top-1 h-3 w-3 rounded-full border-2 border-surface"
                            style={{
                              background:
                                review.action === 'APPROVED'
                                  ? 'var(--success)'
                                  : review.action === 'REJECTED'
                                    ? 'var(--error)'
                                    : 'var(--warning)',
                            }}
                          />
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant={REVIEW_BADGE_VARIANTS[review.action]}>
                              {REVIEW_ACTION_LABEL[review.action]}
                            </Badge>
                            <span className="text-sm font-medium text-text">
                              {reviewerName(review)}
                            </span>
                            <time className="text-xs text-text-muted">
                              {formatPostDateTime(review.createdAt)}
                            </time>
                          </div>
                          {review.comment && (
                            <p className="mt-2 whitespace-pre-wrap text-sm text-text-secondary">
                              {review.comment}
                            </p>
                          )}
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p className="text-sm text-text-muted">Chưa có lịch sử kiểm duyệt.</p>
                  )}
                </section>
              )}
            </div>
          )
        )}
      </Modal>

      <Modal
        open={openModal === 'reject'}
        onClose={() => {
          if (!busy) {
            setOpenModal(null);
            setRejectTargets([]);
          }
        }}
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
              onClick={() => {
                setOpenModal(null);
                setRejectTargets([]);
              }}
              disabled={busy}
            >
              Hủy
            </Button>
            <Button
              type="button"
              variant="danger"
              size="compact"
              loading={busy}
              onClick={() => void submitReject()}
              style={LIST_BUTTON_STYLES.danger}
              className="hover:brightness-90"
            >
              Từ chối
            </Button>
          </>
        }
      >
        {rejectTargets.some((item) => item.status === 'APPROVED') && (
          <p className="mb-3 rounded-lg bg-warning-light p-3 text-sm text-warning">
            Lượt từ chối này sẽ được ghi mới vào lịch sử kiểm duyệt và đưa bài viết về trạng thái
            REJECTED.
          </p>
        )}
        <Textarea
          label="Lý do từ chối"
          value={rejectComment}
          onChange={(event) => {
            setRejectComment(event.target.value);
            if (event.target.value.trim()) setRejectError('');
          }}
          rows={5}
          required
          error={rejectError || undefined}
        />
      </Modal>

      <ConfirmDialog
        open={Boolean(publishTargets)}
        onClose={() => setPublishTargets(null)}
        onConfirm={async () => {
          if (!publishTargets) return;
          const ok = await approvePosts(publishTargets, true);
          if (ok) setPublishTargets(null);
        }}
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
    </ListPage>
  );
}

function PostApprovalDetailSkeleton() {
  return (
    <SkeletonGroup
      label="Đang tải chi tiết bài viết và lịch sử kiểm duyệt..."
      className="space-y-6"
    >
      <div>
        <div className="flex h-7 items-center">
          <Skeleton className="h-5 w-2/3 rounded-md" />
        </div>
        <div className="mt-2 flex h-5 items-center">
          <Skeleton className="h-4 w-5/6 rounded-md" />
        </div>
        <Skeleton variant="block" className="mt-4 h-56 w-full" />
        <div className="mt-3 flex h-4 items-center">
          <Skeleton className="h-3 w-48" />
        </div>
      </div>

      <div className="border-t border-border pt-5">
        <div className="mb-4 flex h-6 items-center">
          <Skeleton className="h-4 w-40 rounded-md" />
        </div>
        <div className="space-y-4 border-l border-border pl-5">
          {Array.from({ length: 2 }, (_, index) => (
            <div key={index} className="space-y-2">
              <div className="flex items-center gap-2">
                <Skeleton className="h-5 w-20 rounded-full" />
                <Skeleton className="h-4 w-32" />
              </div>
              <Skeleton className="h-4 w-3/4" />
            </div>
          ))}
        </div>
      </div>
    </SkeletonGroup>
  );
}
