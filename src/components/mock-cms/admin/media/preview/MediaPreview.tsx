'use client';

import { Download, X } from 'lucide-react';
import { Media } from '@/types/media.type';

import {
  getFileName,
  getFileTypeLabel,
  isImage,
  isVideo,
} from '@/utils/media/media-file';

import { formatDate, formatFileSize } from '@/utils/media/media-format';

import ImagePreview from './ImagePreview';
import VideoPreview from './VideoPreview';

import '@/components/layout/admin/media_styles/MediaPreview.css';
import '@/components/layout/admin/media_styles/MediaFileIcon.css';

interface MediaPreviewProps {
  file: Media;
  onClose: () => void;
  onDownload: (file: Media) => void;
}

export default function MediaPreview({ file, onClose, onDownload }: MediaPreviewProps) {
  const image = isImage(file);
  const video = isVideo(file);

  const unsupported = !image && !video;

  return (
    <div className="media-preview-overlay" onClick={onClose}>
      <div className="media-preview-modal" onClick={(e) => e.stopPropagation()}>
        <div className="media-preview-header">
          <div className="media-preview-info">
            <h2
              className="media-preview-title"
              title={getFileName(file)}
            >
              {getFileName(file)}
            </h2>

            <p className="media-preview-meta">
              {getFileTypeLabel(file)}
              {' • '}
              {formatFileSize(file.fileSize)}
              {' • '}
              {formatDate(file.uploadedAt)}
            </p>
          </div>

          <button
            onClick={onClose}
            className="media-preview-close"
            title="Đóng"
          >
            <X size={22} />
          </button>
        </div>

        <div className="media-preview-body">
          {image && <ImagePreview file={file} />}

          {video && <VideoPreview file={file} />}

          {unsupported && (
            <div className="media-preview-unsupported">
              Định dạng file không hỗ trợ xem trước.
            </div>
          )}
        </div>

        <div className="media-preview-footer">
          <button
            onClick={() => onDownload(file)}
            className="media-preview-download"
          >
            <Download size={16} />
            Tải xuống
          </button>

          <button
            onClick={onClose}
            className="media-preview-close-button"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
