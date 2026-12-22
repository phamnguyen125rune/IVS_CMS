'use client';

import Image from 'next/image';
import { File, FileArchive, Play, Presentation } from 'lucide-react';

import { Media } from '@/types/media.type';
import { getFileExtension, isVideo } from '@/features/admin/media/utils/media-file';

import pdfIcon from '@/app/icon/pdf.png';
import docxIcon from '@/app/icon/docx.png';
import xlsxIcon from '@/app/icon/xlsx.png';

import '@/features/admin/media/styles/MediaFileIcon.css';

interface MediaFileIconProps {
  file: Media;
  size?: number;
  className?: string;
}

export default function MediaFileIcon({ file, size = 64, className = '' }: MediaFileIconProps) {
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

  const extension = getFileExtension(file);
  const image =
    extension === 'pdf'
      ? pdfIcon
      : extension === 'doc' || extension === 'docx'
        ? docxIcon
        : ['xls', 'xlsx', 'xlsm', 'csv'].includes(extension)
          ? xlsxIcon
          : null;

  if (image) {
    return (
      <Image
        src={image}
        alt={extension.toUpperCase()}
        width={size}
        height={size}
        className={`object-contain ${className}`}
      />
    );
  }

  if (['ppt', 'pptx'].includes(extension)) {
    return <Presentation size={size} className={className} />;
  }

  if (['zip', 'rar', '7z'].includes(extension)) {
    return <FileArchive size={size} className={className} />;
  }

  return <File size={size} className={className} />;
}
