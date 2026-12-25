'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { categoryService } from '@/services/category.service';
import { postService } from '@/services/post.service';
import type { PostCategory } from '@/types/category.type';
import type { PostStatus, ResPostListDTO } from '@/types/post.type';

import { POST_PAGE_SIZE } from '../post.constants';

export function usePostList(enabled = true) {
  const requestId = useRef(0);
  const [posts, setPosts] = useState<ResPostListDTO[]>([]);
  const [categories, setCategories] = useState<PostCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [categoryError, setCategoryError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<PostStatus | ''>('');
  const [categoryId, setCategoryId] = useState<number | undefined>();
  const [authorName, setAuthorName] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [deletePost, setDeletePost] = useState<ResPostListDTO | null>(null);

  const fetchPosts = useCallback(async () => {
    if (!enabled) return;
    const currentRequest = ++requestId.current;
    setLoading(true);
    setErrorMessage('');

    try {
      const response = await postService.getPosts(
        {
          keyword: search.trim() || undefined,
          status,
          categoryId,
          authorName: authorName.trim() || undefined,
          fromDate: fromDate || undefined,
          toDate: toDate || undefined,
        },
        page,
        POST_PAGE_SIZE
      );

      if (currentRequest !== requestId.current) return;
      const pages = response.meta?.pages || 0;
      if (pages > 0 && page > pages) {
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
      setTotalPages(0);
      setErrorMessage(error instanceof Error ? error.message : 'Không thể tải danh sách bài viết.');
    } finally {
      if (currentRequest === requestId.current) setLoading(false);
    }
  }, [authorName, categoryId, enabled, fromDate, page, search, status, toDate]);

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
    const timer = window.setTimeout(fetchPosts, 350);
    return () => window.clearTimeout(timer);
  }, [enabled, fetchPosts]);

  const deleteSelectedPost = async () => {
    if (!deletePost || busy) return;
    setBusy(true);
    setErrorMessage('');
    try {
      await postService.deletePost(deletePost.id);
      setDeletePost(null);
      if (posts.length === 1 && page > 1) setPage((current) => current - 1);
      else await fetchPosts();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Không thể xóa bài viết.');
    } finally {
      setBusy(false);
    }
  };

  const changePostStatus = async (
    post: ResPostListDTO,
    action: 'DRAFT' | 'PENDING' | 'PUBLISHED' | 'UNPUBLISHED',
    withdrawReason?: string
  ): Promise<boolean> => {
    if (busy) return false;

    setBusy(true);
    setErrorMessage('');
    try {
      await postService.changeStatus(post.id, action, withdrawReason);
      await fetchPosts();
      return true;
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Không thể thay đổi trạng thái bài viết.'
      );
      return false;
    } finally {
      setBusy(false);
    }
  };

  const setSearchFilter = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const setStatusFilter = (value: PostStatus | '') => {
    setStatus(value);
    setPage(1);
  };

  const setCategoryFilter = (value?: number) => {
    setCategoryId(value);
    setPage(1);
  };

  const setAuthorFilter = (value: string) => {
    setAuthorName(value);
    setPage(1);
  };

  const setDateFilters = (nextFromDate: string, nextToDate: string) => {
    setFromDate(nextFromDate);
    setToDate(nextToDate);
    setPage(1);
  };

  return {
    posts,
    categories,
    loading,
    busy,
    errorMessage: errorMessage || categoryError,
    search,
    status,
    categoryId,
    authorName,
    fromDate,
    toDate,
    page,
    total,
    totalPages,
    deletePost,
    pageSize: POST_PAGE_SIZE,
    setPage,
    setDeletePost,
    setSearchFilter,
    setStatusFilter,
    setCategoryFilter,
    setAuthorFilter,
    setDateFilters,
    fetchPosts,
    deleteSelectedPost,
    changePostStatus,
  };
}
