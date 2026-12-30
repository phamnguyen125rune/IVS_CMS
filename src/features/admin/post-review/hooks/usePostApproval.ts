'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { useToast } from '@/components/ui';
import { postService } from '@/services/post.service';
import type { ResPostDTO, ResPostListDTO, ResPostReviewDTO } from '@/types/post.type';

import { usePostPermissions } from '../../posts/hooks/usePostPermissions';
import {
  BULK_REVIEW_CONCURRENCY,
  type OpenModal,
  type ReviewTab,
} from '../postApproval.constants';

export function usePostApproval() {
  const toast = useToast();
  const requestId = useRef(0);
  const {
    permissions,
    loading: permissionsLoading,
    error: permissionsError,
  } = usePostPermissions();

  const [posts, setPosts] = useState<ResPostListDTO[]>([]);
  const [activeTab, setActiveTab] = useState<ReviewTab>('PENDING');
  const [filterValues, setFilterValues] = useState<Record<string, string>>({ keyword: '' });
  const [appliedKeyword, setAppliedKeyword] = useState('');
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
          ...(activeTab === 'PENDING' ? { status: 'PENDING' } : { reviewAction: activeTab }),
          keyword: appliedKeyword.trim() || undefined,
        },
        page,
        pageSize
      );
      if (currentRequest !== requestId.current) return;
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
    activeTab,
    appliedKeyword,
    page,
    pageSize,
    permissions.reviewView,
    permissionsLoading,
    permissionsError,
  ]);

  useEffect(() => {
    void fetchPosts();
  }, [fetchPosts]);

  const clearSelection = () => setSelectedIds([]);

  const handleTabChange = (nextTab: string) => {
    clearSelection();
    setActiveTab(nextTab as ReviewTab);
    setPage(1);
  };

  const toggleRow = (postId: number) => {
    setSelectedIds((current) => {
      const active = current.filter((item) => visibleIds.has(item));
      return active.includes(postId)
        ? active.filter((item) => item !== postId)
        : [...active, postId];
    });
  };

  const togglePageSelection = (checked: boolean) => {
    setSelectedIds(checked ? posts.map((item) => item.id) : []);
  };

  const closePreview = () => {
    setOpenModal(null);
    setPreviewPost(null);
  };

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

  const runBulkReview = async (
    ids: number[],
    payload: { action: 'APPROVED' | 'REJECTED'; comment: string; publishImmediately?: boolean },
    successLabel: string,
    failLabel: string
  ) => {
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
  };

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

  const startReject = (targets: Array<ResPostListDTO | ResPostDTO>) => {
    setRejectTargets(targets);
    setRejectComment('');
    setRejectError('');
    setOpenModal('reject');
  };

  const closeReject = () => {
    if (!busy) {
      setOpenModal(null);
      setRejectTargets([]);
    }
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

  const validateActionSelection = (action: 'approve' | 'approve-publish' | 'reject') => {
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
      if (activeTab !== 'PENDING') {
        toast.warning('Chỉ có thể duyệt các bài viết ở tab Chờ duyệt.');
        return false;
      }
      return true;
    }
    const canReject =
      activeTab === 'PENDING' ||
      (activeTab === 'APPROVED' && selectedPosts.every((post) => post.status === 'APPROVED'));
    if (!canReject) {
      toast.warning(
        'Chỉ có thể từ chối bài viết ở tab Chờ duyệt hoặc các bài còn ở trạng thái Đã duyệt.'
      );
      return false;
    }
    return true;
  };

  const applySearch = () => {
    clearSelection();
    setAppliedKeyword(filterValues.keyword ?? '');
    setPage(1);
  };

  const resetFilters = () => {
    clearSelection();
    setFilterValues({ keyword: '' });
    setAppliedKeyword('');
    setPage(1);
  };

  const changePageSize = (nextSize: number) => {
    clearSelection();
    setPageSize(nextSize);
    setPage(1);
  };

  const changePage = (nextPage: number) => {
    clearSelection();
    setPage(nextPage);
  };

  const previewCanReject =
    permissions.reviewCreate &&
    (activeTab === 'PENDING' || (activeTab === 'APPROVED' && previewPost?.status === 'APPROVED'));

  return {
    permissions,
    permissionsLoading,
    permissionsError,
    permissionsReady,
    posts,
    activeTab,
    filterValues,
    searchCollapsed,
    validSelectedIds,
    selectedPosts,
    page,
    pageSize,
    total,
    totalPages,
    loading,
    busy,
    error,
    openModal,
    previewPost,
    reviewHistory,
    detailLoading,
    rejectTargets,
    rejectComment,
    rejectError,
    publishTargets,
    previewCanReject,
    setFilterValues,
    setSearchCollapsed,
    setRejectComment,
    setRejectError,
    setPublishTargets,
    setOpenModal,
    fetchPosts,
    handleTabChange,
    toggleRow,
    togglePageSelection,
    openPreview,
    closePreview,
    approvePosts,
    startReject,
    closeReject,
    submitReject,
    validateActionSelection,
    applySearch,
    resetFilters,
    changePageSize,
    changePage,
  };
}
