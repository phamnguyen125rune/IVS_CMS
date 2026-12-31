'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { getDefaultDateRange } from '@/components/admin/list-management';
import { useToast } from '@/components/ui';
import { categoryService } from '@/services/category.service';
import { postService } from '@/services/post.service';
import type { PostCategory } from '@/types/category.type';
import type { PostStatus, ResPostListDTO } from '@/types/post.type';

import { POST_PAGE_SIZE } from '../post.constants';

export type PostStatusAction = 'DRAFT' | 'PENDING' | 'PUBLISHED' | 'UNPUBLISHED';

export interface PostListFilters extends Record<string, string> {
  keyword: string;
  status: string;
  categoryId: string;
  authorName: string;
  fromDate: string;
  toDate: string;
}

export interface PostBulkActionResult {
  succeededIds: number[];
  failed: number;
}

const BULK_ACTION_CONCURRENCY = 10;

function createEmptyFilters(): PostListFilters {
  const { fromDate, toDate } = getDefaultDateRange();
  return {
    keyword: '',
    status: '',
    categoryId: '',
    authorName: '',
    fromDate,
    toDate,
  };
}

const STATUS_ACTION_LABELS: Record<PostStatusAction, string> = {
  PENDING: 'gửi duyệt',
  DRAFT: 'rút về Nháp',
  PUBLISHED: 'xuất bản',
  UNPUBLISHED: 'ngừng xuất bản',
};

export function usePostList(enabled = true) {
  const toast = useToast();
  const requestId = useRef(0);
  const [posts, setPosts] = useState<ResPostListDTO[]>([]);
  const [categories, setCategories] = useState<PostCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [categoryError, setCategoryError] = useState('');
  const [filterValues, setFilterValues] = useState<PostListFilters>(createEmptyFilters);
  const [appliedFilters, setAppliedFilters] = useState<PostListFilters>(createEmptyFilters);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSizeState] = useState(POST_PAGE_SIZE);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const fetchPosts = useCallback(async () => {
    if (!enabled) return;
    const currentRequest = ++requestId.current;
    setLoading(true);
    setErrorMessage('');

    try {
      const response = await postService.getPosts(
        {
          keyword: appliedFilters.keyword.trim() || undefined,
          status: (appliedFilters.status || '') as PostStatus | '',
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
        setPageSizeState(serverPageSize);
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
    } catch (error) {
      if (currentRequest !== requestId.current) return;
      setPosts([]);
      setTotal(0);
      setTotalPages(1);
      setErrorMessage(error instanceof Error ? error.message : 'Không thể tải danh sách bài viết.');
    } finally {
      if (currentRequest === requestId.current) setLoading(false);
    }
  }, [appliedFilters, enabled, page, pageSize]);

  useEffect(() => {
    if (!enabled) return;
    categoryService
      .getAllCategories()
      .then((result) => setCategories(result || []))
      .catch((error: unknown) =>
        setCategoryError(
          error instanceof Error ? error.message : 'Không thể tải danh sách danh mục.'
        )
      );
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    void fetchPosts();
  }, [enabled, fetchPosts]);

  const deleteSelectedPosts = async (postIds: number[]): Promise<PostBulkActionResult | null> => {
    const uniqueIds = Array.from(new Set(postIds));
    if (uniqueIds.length === 0 || busy) return null;

    setBusy(true);
    setErrorMessage('');
    try {
      const results = await runInBatches(uniqueIds, (id) => postService.deletePost(id));
      const succeededIds = results.flatMap((result) =>
        result.status === 'fulfilled' ? [result.value] : []
      );
      const failed = results.length - succeededIds.length;

      if (succeededIds.length > 0) {
        if (succeededIds.length >= posts.length && page > 1) {
          setPage((current) => Math.max(1, current - 1));
        } else {
          await fetchPosts();
        }
      }

      if (failed === 0) {
        toast.success(`Đã xóa ${succeededIds.length} bài viết.`);
      } else if (succeededIds.length === 0) {
        toast.error(`Không thể xóa ${failed} bài viết đã chọn. Vui lòng thử lại.`);
      } else {
        toast.error(
          `Đã xóa ${succeededIds.length} bài viết; ${failed} bài viết thất bại. Vui lòng kiểm tra và thử lại.`
        );
      }

      return { succeededIds, failed };
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Không thể xóa bài viết đã chọn.');
      return null;
    } finally {
      setBusy(false);
    }
  };

  const changePostsStatus = async (
    postIds: number[],
    action: PostStatusAction,
    withdrawReason?: string
  ): Promise<PostBulkActionResult | null> => {
    const uniqueIds = Array.from(new Set(postIds));
    if (uniqueIds.length === 0 || busy) return null;

    setBusy(true);
    setErrorMessage('');
    try {
      const results = await runInBatches(uniqueIds, (id) =>
        postService.changeStatus(id, action, withdrawReason)
      );
      const succeededIds = results.flatMap((result) =>
        result.status === 'fulfilled' ? [result.value] : []
      );
      const failed = results.length - succeededIds.length;

      if (succeededIds.length > 0) {
        await fetchPosts();
      }

      const actionLabel = STATUS_ACTION_LABELS[action];
      if (failed === 0) {
        toast.success(`Đã ${actionLabel} ${succeededIds.length} bài viết.`);
      } else if (succeededIds.length === 0) {
        toast.error(`Không thể ${actionLabel} ${failed} bài viết đã chọn. Vui lòng thử lại.`);
      } else {
        toast.error(
          `Đã ${actionLabel} ${succeededIds.length} bài viết; ${failed} bài viết thất bại. Vui lòng kiểm tra và thử lại.`
        );
      }

      return { succeededIds, failed };
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Không thể thay đổi trạng thái bài viết.'
      );
      return null;
    } finally {
      setBusy(false);
    }
  };

  const updateFilter = useCallback((name: string, value: string) => {
    setFilterValues((current) => ({
      ...current,
      [name]: value,
    }));
  }, []);

  const submitSearch = useCallback(() => {
    setAppliedFilters({ ...filterValues });
    setPage(1);
  }, [filterValues]);

  const resetFilters = useCallback(() => {
    const nextFilters = createEmptyFilters();
    setFilterValues(nextFilters);
    setAppliedFilters(nextFilters);
    setPage(1);
  }, []);

  const setPageSize = useCallback((nextPageSize: number) => {
    setPageSizeState(nextPageSize);
    setPage(1);
  }, []);

  return {
    posts,
    categories,
    loading,
    busy,
    errorMessage: errorMessage || categoryError,
    filterValues,
    page,
    pageSize,
    total,
    totalPages,
    setPage,
    setPageSize,
    updateFilter,
    submitSearch,
    resetFilters,
    fetchPosts,
    deleteSelectedPosts,
    changePostsStatus,
  };
}

async function runInBatches(ids: number[], task: (id: number) => Promise<unknown>) {
  const results: PromiseSettledResult<number>[] = [];
  for (let offset = 0; offset < ids.length; offset += BULK_ACTION_CONCURRENCY) {
    const batch = ids.slice(offset, offset + BULK_ACTION_CONCURRENCY);
    results.push(
      ...(await Promise.allSettled(
        batch.map(async (id) => {
          await task(id);
          return id;
        })
      ))
    );
  }
  return results;
}
