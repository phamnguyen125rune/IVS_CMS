'use client';

import { Download, Eye, Trash2 } from 'lucide-react';

import { Media } from '@/types/media.type';

import {
  getFileName,
  getFileTypeLabel,
  isImage,
  canPreview,
} from '@/features/admin/media/utils/media-file';

import { formatFileSize } from '@/features/admin/media/utils/media-format';
import MediaFileIcon from './MediaFileIcon';

import '@/features/admin/media/styles/MediaCard.css';

interface MediaCardProps {
  item: Media;
  onPreview: (item: Media) => void;
  onDownload: (item: Media) => void;
  onDelete: (id: number) => void;
}

export default function MediaCard({ item, onPreview, onDownload, onDelete }: MediaCardProps) {
  return (
    <div className="media-card">
      <div className="media-card__preview">
        {isImage(item) ? (
          <img
            src={`/api/v1/media/${item.mediaId}/view`}
            alt={getFileName(item)}
            className="media-card__image"
          />
        ) : (
          <div className="media-card__file">
            <MediaFileIcon file={item} size={130} className="media-card__icon" />
          </div>
        )}

        <div className="media-card__actions">
          <button
            type="button"
            onClick={() => onPreview(item)}
            className="media-card__action media-card__action--preview"
            title={canPreview(item) ? 'Xem' : 'Thông tin / Download'}
          >
            <Eye size={16} />
          </button>

          <button
            type="button"
            onClick={() => onDownload(item)}
            className="media-card__action media-card__action--download"
            title="Tải xuống"
          >
            <Download size={16} />
          </button>

          <button
            type="button"
            onClick={() => onDelete(item.mediaId)}
            className="media-card__action media-card__action--delete"
            title="Xóa"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      <div className="media-card__info">
        <p className="media-card__name" title={getFileName(item)}>
          {getFileName(item)}
        </p>

        <div className="media-card__meta">
          <p className="media-card__size">{formatFileSize(item.fileSize)}</p>

          <span className="media-card__type">{getFileTypeLabel(item)}</span>
        </div>
      </div>
    </div>
  );
}
