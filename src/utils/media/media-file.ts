import { Media } from '@/types/media.type';

export const getFileName = (item: Media) => {
  return item.fileName || 'Không có tên';
};

export const getFileExtension = (item: Media) => {
  if (item.fileType?.trim()) {
    const fileType = item.fileType.toLowerCase().trim();

    if (!fileType.includes('/')) {
      return fileType.replace('.', '').trim();
    }
  }

  const cleanName = (item.fileName || '').split('?')[0].split('#')[0];
  const parts = cleanName.split('.');

  if (parts.length <= 1) return '';

  return parts.pop()?.toLowerCase().trim() || '';
};

export const getMimeType = (item: Media) => {
  return (item.mimeType || item.fileType || '').toLowerCase().trim();
};

export const isImage = (item: Media) => {
  const mimeType = getMimeType(item);

  if (mimeType.startsWith('image/')) return true;

  return ['jpg', 'jpeg', 'png', 'webp', 'bmp', 'svg', 'avif'].includes(
    getFileExtension(item)
  );
};

export const isGif = (item: Media) => {
  return getMimeType(item) === 'image/gif' || getFileExtension(item) === 'gif';
};

export const isVideo = (item: Media) => {
  const mimeType = getMimeType(item);

  if (mimeType.startsWith('video/')) return true;

  return ['mp4', 'webm', 'ogg', 'mov', 'm4v'].includes(getFileExtension(item));
};

export const canPreview = (item: Media) => {
  return isImage(item) || isVideo(item);
};

export const getFileTypeLabel = (item: Media) => {
  if (isVideo(item)) return 'Video';
  if (isGif(item)) return 'GIF';
  if (isImage(item)) return 'Hình ảnh';

  return getFileExtension(item).toUpperCase() || 'FILE';
};