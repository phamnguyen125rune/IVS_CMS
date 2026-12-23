'use client';

import { Media } from '@/types/media.type';
import { getMimeType } from '@/features/admin/media/utils/media-file';

import '@/features/admin/media/styles/MediaPreview.css';

interface VideoPreviewProps {
  file: Media;
}

export default function VideoPreview({ file }: VideoPreviewProps) {
  const viewUrl = `/api/v1/media/${file.mediaId}/view`;
  const mimeType = getMimeType(file);

  return (
    <div className="video-preview-container">
      <video controls preload="metadata" className="video-preview">
        <source src={viewUrl} type={mimeType.startsWith('video/') ? mimeType : undefined} />
        Trình duyệt không hỗ trợ phát video.
      </video>
    </div>
  );
}
