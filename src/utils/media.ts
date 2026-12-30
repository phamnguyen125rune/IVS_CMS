export const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
] as const;

export const MAX_IMAGE_FILE_SIZE = 10 * 1024 * 1024;

export function getMediaViewUrl(mediaId: number, filePath?: string | null): string {
  return filePath?.trim() || `/api/v1/media/${mediaId}/view`;
}

export function validateImageFile(file?: File | null): string | null {
  if (!file || !(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    return 'Vui lòng chọn ảnh JPEG, PNG, GIF hoặc WebP.';
  }
  if (file.size > MAX_IMAGE_FILE_SIZE) {
    return 'Ảnh không được vượt quá 10 MB.';
  }
  return null;
}
