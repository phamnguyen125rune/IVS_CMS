'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useToast } from '@/components/ui';
import { apiFetch } from '@/utils/api-client';
import { LIST_PAGE_SIZE_OPTIONS } from '@/components/admin/list-management';
import { Media, MediaResponse } from '@/types/media.type';

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const DEFAULT_PAGE_SIZE = LIST_PAGE_SIZE_OPTIONS[0];
const GRID_BATCH_SIZE = 20;

export function useMedia() {
  const toast = useToast();

  // Dữ liệu dạng danh sách
  const [mediaList, setMediaList] = useState<Media[]>([]);
  const [search, setSearch] = useState('');
  const [fileFilter, setFileFilter] = useState('all');

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  // Dữ liệu dạng lưới
  const [gridMediaList, setGridMediaList] = useState<Media[]>([]);
  const [gridLoading, setGridLoading] = useState(true);
  const [gridLoadingMore, setGridLoadingMore] = useState(false);
  const [gridHasMore, setGridHasMore] = useState(true);

  const gridPageRef = useRef(0);
  const gridRequestIdRef = useRef(0);
  const gridRequestInFlightRef = useRef(false);

  // Trạng thái chung
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [pendingDeleteIds, setPendingDeleteIds] = useState<number[] | null>(null);

  // Load dữ liệu dạng danh sách, giữ nguyên phân trang
  const loadMedia = async (
    keyword = search,
    filter = fileFilter,
    currentPage = page,
    currentPageSize = pageSize
  ) => {
    try {
      setLoading(true);

      const params = new URLSearchParams();

      if (keyword.trim()) {
        params.set('keyword', keyword.trim());
      }

      if (filter && filter !== 'all') {
        params.set('fileType', filter);
      }

      params.set('page', String(currentPage));
      params.set('size', String(currentPageSize));

      const data = await apiFetch<MediaResponse>(`/api/v1/media?${params.toString()}`);

      if (Array.isArray(data)) {
        setMediaList(data);
        setPage(1);
        setPageSize(currentPageSize);
        setTotal(data.length);
        setTotalPages(data.length > 0 ? 1 : 0);
      } else {
        const result = Array.isArray(data.result)
          ? data.result
          : Array.isArray(data.data)
            ? data.data
            : [];

        setMediaList(result);

        if (data.meta) {
          setPage(data.meta.page);
          setPageSize(data.meta.size);
          setTotal(data.meta.total);
          setTotalPages(data.meta.pages);
        } else {
          setPage(currentPage);
          setPageSize(currentPageSize);
          setTotal(result.length);
          setTotalPages(result.length > 0 ? 1 : 0);
        }
      }

      setSearch(keyword);
      setFileFilter(filter);
    } finally {
      setLoading(false);
    }
  };

  // Load dữ liệu dạng lưới từ đầu
  const loadGridMedia = async (keyword = search, filter = fileFilter) => {
    const requestId = ++gridRequestIdRef.current;

    gridPageRef.current = 0;
    gridRequestInFlightRef.current = true;

    setGridMediaList([]);
    setGridHasMore(true);
    setGridLoading(true);
    setGridLoadingMore(false);

    try {
      const params = new URLSearchParams();

      if (keyword.trim()) {
        params.set('keyword', keyword.trim());
      }

      if (filter && filter !== 'all') {
        params.set('fileType', filter);
      }

      params.set('page', '1');
      params.set('size', String(GRID_BATCH_SIZE));

      const data = await apiFetch<MediaResponse>(`/api/v1/media?${params.toString()}`);

      // Bỏ qua response cũ nếu có yêu cầu tải mới hơn
      if (requestId !== gridRequestIdRef.current) return;

      if (Array.isArray(data)) {
        setGridMediaList(data);
        gridPageRef.current = 1;
        setGridHasMore(false);
        return;
      }

      const result = Array.isArray(data.result)
        ? data.result
        : Array.isArray(data.data)
          ? data.data
          : [];

      setGridMediaList(result);
      gridPageRef.current = 1;

      const hasMore = data.meta
        ? data.meta.page < data.meta.pages
        : result.length >= GRID_BATCH_SIZE;

      setGridHasMore(hasMore);
    } finally {
      if (requestId === gridRequestIdRef.current) {
        gridRequestInFlightRef.current = false;
        setGridLoading(false);
      }
    }
  };

  // Tải thêm dữ liệu khi cuộn xuống cuối lưới
  const loadMoreGridMedia = useCallback(async () => {
    if (gridRequestInFlightRef.current || !gridHasMore || gridLoading) {
      return;
    }

    const requestId = gridRequestIdRef.current;
    const nextPage = gridPageRef.current + 1;

    gridRequestInFlightRef.current = true;
    setGridLoadingMore(true);

    try {
      const params = new URLSearchParams();

      if (search.trim()) {
        params.set('keyword', search.trim());
      }

      if (fileFilter && fileFilter !== 'all') {
        params.set('fileType', fileFilter);
      }

      params.set('page', String(nextPage));
      params.set('size', String(GRID_BATCH_SIZE));

      const data = await apiFetch<MediaResponse>(`/api/v1/media?${params.toString()}`);

      // Không nối dữ liệu của điều kiện tìm kiếm cũ
      if (requestId !== gridRequestIdRef.current) return;

      if (Array.isArray(data)) {
        setGridMediaList(data);
        gridPageRef.current = nextPage;
        setGridHasMore(false);
        return;
      }

      const result = Array.isArray(data.result)
        ? data.result
        : Array.isArray(data.data)
          ? data.data
          : [];

      setGridMediaList((current) => {
        const existingIds = new Set(current.map((item) => item.mediaId));

        return [...current, ...result.filter((item) => !existingIds.has(item.mediaId))];
      });

      gridPageRef.current = nextPage;

      const hasMore = data.meta
        ? data.meta.page < data.meta.pages
        : result.length >= GRID_BATCH_SIZE;

      setGridHasMore(hasMore);
    } finally {
      if (requestId === gridRequestIdRef.current) {
        gridRequestInFlightRef.current = false;
        setGridLoadingMore(false);
      }
    }
  }, [search, fileFilter, gridHasMore, gridLoading]);

  const changePage = async (nextPage: number) => {
    if (nextPage < 1 || nextPage > totalPages || nextPage === page) return;

    await loadMedia(search, fileFilter, nextPage, pageSize);
  };

  const changePageSize = async (nextSize: number) => {
    if (nextSize < 1 || nextSize === pageSize) return;

    await loadMedia(search, fileFilter, 1, nextSize);
  };

  const uploadFiles = async (files: File[]) => {
    const validFiles: File[] = [];
    const oversizedFiles: File[] = [];

    files.forEach((file) => {
      if (file.size > MAX_FILE_SIZE) {
        oversizedFiles.push(file);
      } else {
        validFiles.push(file);
      }
    });

    if (oversizedFiles.length > 0 && validFiles.length === 0) {
      toast.warning(
        `Các file sau vượt quá giới hạn 10MB:\n\n${oversizedFiles.map((file) => file.name).join('\n')}`
      );
    }

    if (validFiles.length === 0) return;

    try {
      setUploading(true);

      for (const file of validFiles) {
        const formData = new FormData();
        formData.append('file', file);

        await apiFetch('/api/v1/media/upload', {
          method: 'POST',
          body: formData,
        });
      }

      await Promise.all([
        loadMedia(search, fileFilter, 1, pageSize),
        loadGridMedia(search, fileFilter),
      ]);

      const skippedFilesMessage =
        oversizedFiles.length > 0
          ? ` Đã bỏ qua ${oversizedFiles.length} file vượt giới hạn 10MB.`
          : '';

      toast.success(`Đã tải lên ${validFiles.length} file thành công.${skippedFilesMessage}`);
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? `Upload thất bại: ${error.message}` : 'Upload thất bại');
    } finally {
      setUploading(false);
    }
  };

  const deleteMedia = async (id: number) => {
    setPendingDeleteIds([id]);
  };

  const deleteMultipleMedia = async (ids: number[]) => {
    if (ids.length === 0) return;
    setPendingDeleteIds(ids);
  };

  const confirmDelete = async (): Promise<boolean> => {
    if (!pendingDeleteIds?.length || deleting) return false;

    const idsToDelete = [...pendingDeleteIds];

    setDeleting(true);

    try {
      for (const id of idsToDelete) {
        await apiFetch(`/api/v1/media/${id}`, {
          method: 'DELETE',
        });
      }

      const remainingTotal = Math.max(0, total - idsToDelete.length);
      const nextTotalPages = Math.ceil(remainingTotal / pageSize);
      const nextPage = Math.min(page, Math.max(1, nextTotalPages));

      await Promise.all([
        loadMedia(search, fileFilter, nextPage, pageSize),
        loadGridMedia(search, fileFilter),
      ]);

      toast.success(
        idsToDelete.length === 1
          ? 'Xóa file thành công!'
          : `Đã xóa ${idsToDelete.length} file thành công!`
      );

      return true;
    } catch (error) {
      toast.error(
        error instanceof Error ? `Xóa file thất bại: ${error.message}` : 'Xóa file thất bại'
      );

      return false;
    } finally {
      setDeleting(false);
      setPendingDeleteIds(null);
    }
  };

  const downloadMultipleMedia = (ids: number[]) => {
    if (ids.length === 0) return;

    const selectedFiles = mediaList.filter((item) => ids.includes(item.mediaId));

    selectedFiles.forEach((item) => {
      const link = document.createElement('a');
      link.href = `/api/v1/media/${item.mediaId}/download`;
      link.download = item.fileName;

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    });
  };

  const searchAndFilter = async (keyword: string, filter: string) => {
    await Promise.all([loadMedia(keyword, filter, 1, pageSize), loadGridMedia(keyword, filter)]);
  };

  useEffect(() => {
    void Promise.all([loadMedia('', 'all', 1, DEFAULT_PAGE_SIZE), loadGridMedia('', 'all')]);
  }, []);

  return {
    // Danh sách
    mediaList,
    search,
    fileFilter,
    page,
    pageSize,
    total,
    totalPages,
    pageSizeOptions: LIST_PAGE_SIZE_OPTIONS,
    loading,

    // Lưới
    gridMediaList,
    gridLoading,
    gridLoadingMore,
    gridHasMore,
    loadMoreGridMedia,

    // Trạng thái chung
    uploading,
    deleting,
    pendingDeleteCount: pendingDeleteIds?.length ?? 0,

    // Actions
    loadMedia,
    changePage,
    changePageSize,
    uploadFiles,
    deleteMedia,
    deleteMultipleMedia,
    confirmDelete,
    cancelDelete: () => setPendingDeleteIds(null),
    downloadMultipleMedia,
    searchAndFilter,
  };
}
