'use client';

import { useEffect, useState } from 'react';
import { useToast } from '@/components/ui';
import { apiFetch } from '@/utils/api-client';
import { Media, MediaResponse } from '@/types/media.type';
import { isVideo } from '@/features/admin/media/utils/media-file';
import {
  MAX_DELETE_VIDEO,
  MAX_MEDIA_FILE_SIZE_BYTES,
  MAX_MEDIA_FILE_SIZE_MB,
} from '../media.constants';

export function useMedia() {
  const toast = useToast();
  const [mediaList, setMediaList] = useState<Media[]>([]);
  const [search, setSearch] = useState('');
  const [fileFilter, setFileFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [pendingDeleteIds, setPendingDeleteIds] = useState<number[] | null>(null);

  const loadMedia = async (keyword = search, filter = fileFilter) => {
    try {
      setLoading(true);

      const params = new URLSearchParams();

      if (keyword.trim()) params.set('keyword', keyword.trim());
      if (filter && filter !== 'all') params.set('fileType', filter);

      const query = params.toString();
      const url = `/api/v1/media${query ? `?${query}` : ''}`;

      const data = await apiFetch<MediaResponse>(url);

      if (Array.isArray(data)) {
        setMediaList(data);
      } else if (Array.isArray(data.result)) {
        setMediaList(data.result);
      } else if (Array.isArray(data.data)) {
        setMediaList(data.data);
      } else {
        setMediaList([]);
      }

      setSearch(keyword);
      setFileFilter(filter);
    } finally {
      setLoading(false);
    }
  };

  const uploadFiles = async (files: File[]) => {
    const validFiles: File[] = [];
    const oversizedFiles: File[] = [];

    files.forEach((file) => {
      if (file.size > MAX_MEDIA_FILE_SIZE_BYTES) {
        oversizedFiles.push(file);
      } else {
        validFiles.push(file);
      }
    });

    if (oversizedFiles.length > 0 && validFiles.length === 0) {
      toast.warning(
        `Các file sau vượt quá giới hạn ${MAX_MEDIA_FILE_SIZE_MB}MB:\n\n${oversizedFiles.map((file) => file.name).join('\n')}`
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

      await loadMedia(search, fileFilter);
      const skippedFilesMessage =
        oversizedFiles.length > 0
          ? ` Đã bỏ qua ${oversizedFiles.length} file vượt giới hạn ${MAX_MEDIA_FILE_SIZE_MB}MB.`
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
      mediaList.some((item: Media) => item.mediaId === id && isVideo(item))
    );

    if (videoIds.length > MAX_DELETE_VIDEO) {
      toast.error(`Mỗi lần chỉ được xóa tối đa ${MAX_DELETE_VIDEO} video!`);
      return;
    }

    setPendingDeleteIds(ids);
  };

  const confirmDelete = async (): Promise<boolean> => {
    if (!pendingDeleteIds?.length || deleting) return false;

    const idsToDelete = [...pendingDeleteIds];

    setDeleting(true);
    if (idsToDelete.length > 1) setLoading(true);

    console.log('========== START DELETE MEDIA ==========');
    console.log('Media IDs:', idsToDelete);

    try {
      for (const id of idsToDelete) {
        console.log(`STEP 1 - Sending DELETE request: ${id}`);

        await apiFetch(`/api/v1/media/${id}`, {
          method: 'DELETE',
        });

        console.log(`STEP 2 - DELETE request successful: ${id}`);
      }

      console.log('STEP 3 - Reloading media list');

      await loadMedia(search, fileFilter);

      console.log('STEP 4 - DELETE ALL SUCCESS');

      toast.success(
        idsToDelete.length === 1
          ? 'Xóa file thành công!'
          : `Đã xóa ${idsToDelete.length} file thành công!`
      );
      return true;
    } catch (error) {
      console.error('========== DELETE MEDIA FAILED ==========');
      console.error('Media IDs:', idsToDelete);
      console.error('Error:', error);

      toast.error(
        error instanceof Error ? `Xóa file thất bại: ${error.message}` : 'Xóa file thất bại'
      );
      return false;
    } finally {
      setLoading(false);
      setDeleting(false);
      setPendingDeleteIds(null);

      console.log('========== END DELETE MEDIA ==========');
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
    await loadMedia(keyword, filter);
  };

  useEffect(() => {
    loadMedia('', 'all');
  }, []);

  return {
    mediaList,
    search,
    fileFilter,
    loading,
    uploading,
    deleting,
    pendingDeleteCount: pendingDeleteIds?.length ?? 0,
    loadMedia,
    uploadFiles,
    deleteMedia,
    deleteMultipleMedia,
    confirmDelete,
    cancelDelete: () => setPendingDeleteIds(null),
    downloadMultipleMedia,
    searchAndFilter,
  };
}
