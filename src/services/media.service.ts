import type { Media, MediaResponse } from '@/types/media.type';
import { apiFetch } from '@/utils/api-client';

export interface GetMediaListParams {
  fileType?: string;
  keyword?: string;
  page?: number;
  size?: number;
}

export const mediaService = {
  async uploadMedia(file: File, signal?: AbortSignal): Promise<Media> {
    const uploadData = new FormData();
    uploadData.append('file', file);

    const response = await apiFetch<Media | { data: Media }>('/api/v1/media/upload', {
      method: 'POST',
      body: uploadData,
      signal,
    });

    const result =
      response && typeof response === 'object' && 'data' in response ? response.data : response;

    if (!result?.mediaId) {
      throw new Error('Máy chủ không trả về ID ảnh hợp lệ.');
    }

    return result;
  },

  async getMediaList(params: GetMediaListParams = {}) {
    const query = new URLSearchParams();
    if (params.keyword?.trim()) {
      query.set('keyword', params.keyword.trim());
    }
    if (params.fileType && params.fileType !== 'all') {
      query.set('fileType', params.fileType);
    }
    query.set('page', String(params.page ?? 1));
    query.set('size', String(params.size ?? 10));

    const response = await apiFetch<MediaResponse>(`/api/v1/media?${query.toString()}`);
    const items = Array.isArray(response) ? response : response.result || response.data || [];
    const meta = Array.isArray(response) ? undefined : response.meta;

    return { items, meta };
  },

  async deleteMedia(id: number): Promise<void> {
    await apiFetch(`/api/v1/media/${id}`, {
      method: 'DELETE',
    });
  },
};
