import { apiFetch } from '@/utils/api-client';
import type { BannerApiResponse } from '@/types/banner.type';
import type { ReqHomeSettingDTO, ResHomeSettingDTO } from '@/types/home-setting.type';
import type { Media } from '@/types/media.type';

/**
 * Chuẩn hóa URL hiển thị ảnh Media:
 * - Ảnh Cloudinary / URL tuyệt đối (http/https) hoặc path bắt đầu bằng '/' -> dùng trực tiếp.
 * - Ảnh cũ lưu đường dẫn tương đối trên server (vd: "uploads/xxx.jpg") -> đi qua proxy GET /api/v1/media/{id}/view.
 */
export function resolveMediaUrl(media: Media): string {
  const raw = (media.filePath || '').trim();
  if (/^https?:\/\//i.test(raw) || raw.startsWith('/')) {
    return raw;
  }
  return `/api/v1/media/${media.mediaId}/view`;
}

export const homeSettingService = {
  getSetting: () => {
    return apiFetch<BannerApiResponse<ResHomeSettingDTO>>('/api/v1/home-settings');
  },

  updateSetting: (dto: ReqHomeSettingDTO) => {
    return apiFetch<BannerApiResponse<ResHomeSettingDTO>>('/api/v1/home-settings', {
      method: 'PUT',
      body: JSON.stringify(dto),
    });
  },

  getMediaImages: async (keyword?: string): Promise<Media[]> => {
    const query = new URLSearchParams();
    if (keyword && keyword.trim()) {
      query.append('keyword', keyword.trim());
    }
    const qs = query.toString();
    const list = await apiFetch<Media[]>(`/api/v1/media${qs ? `?${qs}` : ''}`);
    if (!Array.isArray(list)) return [];
    return list.filter((item) => {
      const mime = (item.mimeType || '').toLowerCase();
      const ext = (item.fileType || '').toLowerCase();
      return (
        mime.startsWith('image/') ||
        ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(ext)
      );
    });
  },

  uploadImage: (file: File): Promise<Media> => {
    const formData = new FormData();
    formData.append('file', file);
    return apiFetch<Media>('/api/v1/media/upload', {
      method: 'POST',
      body: formData,
    });
  },
};
