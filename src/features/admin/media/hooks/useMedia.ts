'use client';

import { useCallback, useEffect, useState } from 'react';

import { useToast } from '@/components/ui';
import { apiFetch } from '@/utils/api-client';
import { Media } from '@/types/media.type';
import { isVideo } from '@/features/admin/media/utils/media-file';

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_DELETE_VIDEO = 2;
const DEFAULT_PAGE_SIZE = 5;
const ALLOWED_PAGE_SIZES = [5, 10, 20, 50, 100];

interface MediaPaginationMeta {
  page: number;
  size: number;
  total: number;
  pages: number;
}

interface PaginatedMediaResponse {
  result: Media[];
  meta: MediaPaginationMeta;
}

interface MediaApiResponse {
  result?: Media[];
  data?: Media[];
  meta?: Partial<MediaPaginationMeta>;
}

export function useMedia() {
  const toast = useToast();

  const [mediaList, setMediaList] = useState<Media[]>([]);
  const [search, setSearch] = useState('');
  const [fileFilter, setFileFilter] = useState('all');

  const [page, setPage] = useState(1);
  const [pageSize, setPageSizeState] = useState(DEFAULT_PAGE_SIZE);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [pendingDeleteIds, setPendingDeleteIds] = useState<number[] | null>(null);

  const loadMedia = useCallback(
    async (
      keyword = search,
      filter = fileFilter,
      requestedPage = page,
      requestedSize = pageSize
    ) => {
      setLoading(true);

      try {
        const safePage = Math.max(1, requestedPage);
        const safeSize = ALLOWED_PAGE_SIZES.includes(requestedSize)
          ? requestedSize
          : DEFAULT_PAGE_SIZE;

        const params = new URLSearchParams();

        if (keyword.trim()) {
          params.set('keyword', keyword.trim());
        }

        params.set('fileType', filter || 'all');
        params.set('page', String(safePage));
        params.set('size', String(safeSize));

        const data = await apiFetch<PaginatedMediaResponse | MediaApiResponse>(
          `/api/v1/media?${params.toString()}`
        );

        const response = data as MediaApiResponse;
        const items = Array.isArray(response.result)
          ? response.result
          : Array.isArray(response.data)
            ? response.data
            : [];

        const meta = response.meta;

        const responsePage = typeof meta?.page === 'number' ? meta.page : safePage;

        const responseSize = typeof meta?.size === 'number' ? meta.size : safeSize;

        const responseTotal = typeof meta?.total === 'number' ? meta.total : items.length;

        const responsePages =
          typeof meta?.pages === 'number' ? meta.pages : Math.ceil(responseTotal / responseSize);

        setMediaList(items);
        setSearch(keyword);
        setFileFilter(filter);
        setPage(responsePage);
        setPageSizeState(responseSize);
        setTotal(responseTotal);
        setTotalPages(responsePages);
      } catch (error) {
        console.error('Failed to load media:', error);
        toast.error(
          error instanceof Error
            ? `Không thể tải danh sách Media: ${error.message}`
            : 'Không thể tải danh sách Media.'
        );
      } finally {
        setLoading(false);
      }
    },
    [search, fileFilter, page, pageSize, toast]
  );

  const changePage = async (nextPage: number) => {
    if (loading) return;
    if (nextPage < 1 || nextPage > totalPages) return;

    await loadMedia(search, fileFilter, nextPage, pageSize);
  };

  const changePageSize = async (nextSize: number) => {
    if (!ALLOWED_PAGE_SIZES.includes(nextSize)) return;

    await loadMedia(search, fileFilter, 1, nextSize);
  };

  const searchAndFilter = async (keyword: string, filter: string) => {
    await loadMedia(keyword, filter, 1, pageSize);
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
        `Các file sau vượt quá giới hạn 10MB:\n\n${oversizedFiles
          .map((file) => file.name)
          .join('\n')}`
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

      // File mới thường nằm ở đầu danh sách.
      await loadMedia(search, fileFilter, 1, pageSize);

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

    const videoIds = ids.filter((id) =>
      mediaList.some((item) => item.mediaId === id && isVideo(item))
    );

    if (videoIds.length > MAX_DELETE_VIDEO) {
      toast.error(`Mỗi lần chỉ được xóa tối đa ${MAX_DELETE_VIDEO} video!`);
      return;
    }

    setPendingDeleteIds(ids);
  };

  const confirmDelete = async () => {
    if (!pendingDeleteIds?.length || deleting) return;

    const idsToDelete = [...pendingDeleteIds];

    setDeleting(true);

    try {
      for (const id of idsToDelete) {
        await apiFetch(`/api/v1/media/${id}`, {
          method: 'DELETE',
        });
      }

      // Backend sẽ trả về trang hợp lệ nếu trang hiện tại đã trống.
      await loadMedia(search, fileFilter, page, pageSize);

      toast.success(
        idsToDelete.length === 1
          ? 'Xóa file thành công!'
          : `Đã xóa ${idsToDelete.length} file thành công!`
      );
    } catch (error) {
      console.error('Delete media failed:', error);

      toast.error(
        error instanceof Error ? `Xóa file thất bại: ${error.message}` : 'Xóa file thất bại'
      );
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

  useEffect(() => {
    void loadMedia('', 'all', 1, DEFAULT_PAGE_SIZE);
    // Chỉ tải dữ liệu ban đầu một lần.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    mediaList,
    search,
    fileFilter,
    page,
    pageSize,
    total,
    totalPages,
    loading,
    uploading,
    deleting,
    pendingDeleteCount: pendingDeleteIds?.length ?? 0,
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
