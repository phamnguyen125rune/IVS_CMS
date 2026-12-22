'use client';

import { File, Play } from 'lucide-react';

import { Media } from '@/types/media.type';
import { isVideo } from '@/utils/media/media-file';

interface MediaFileIconProps {
  file: Media;
  size?: number;
  className?: string;
}

export default function MediaFileIcon({
  file,
  size = 64,
  className = '',
}: MediaFileIconProps) {
  if (isVideo(file)) {
    const viewUrl = `/api/v1/media/${file.mediaId}/view`;
  
    return (
      <div className={`media-file-video ${className}`}>
        <video
          src={viewUrl}
          muted
          preload="metadata"
          playsInline
          className="media-file-video__thumbnail"
        />
  
        <div className="media-file-video__play">
          <Play fill="white" stroke="white" />
        </div>
      </div>
    );
  }

  return <File size={size} className={className} />;
}