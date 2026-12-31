'use client';

import { Download, Trash2, X } from 'lucide-react';
import { LIST_BUTTON_STYLES } from '@/components/admin/list-management/button-colors';
import { Button } from '@/components/ui';
import { Media } from '@/types/media.type';

import {
  getFileName,
  getFileTypeLabel,
  isImage,
  isVideo,
} from '@/features/admin/media/utils/media-file';

import { formatDate, formatFileSize } from '@/features/admin/media/utils/media-format';

import ImagePreview from './ImagePreview';
import VideoPreview from './VideoPreview';

interface MediaPreviewProps {
  file: Media;
  busy?: boolean;
  onClose: () => void;
  onDownload: (file: Media) => void;
  onDelete?: (file: Media) => void;
}

export default function MediaPreview({
  file,
  busy = false,
  onClose,
  onDownload,
  onDelete,
}: MediaPreviewProps) {
  const image = isImage(file);
  const video = isVideo(file);
  const unsupported = !image && !video;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 md:p-6"
      onClick={onClose}
    >
      <div
        className="relative flex h-[92vh] w-full max-w-7xl flex-col overflow-hidden rounded-2xl bg-surface shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-border px-5 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold text-text" title={getFileName(file)}>
              {getFileName(file)}
            </h2>

            <p className="mt-1 text-xs text-text-muted">
              {getFileTypeLabel(file)}
              {' • '}
              {formatFileSize(file.fileSize)}
              {' • '}
              {formatDate(file.uploadedAt)}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="ml-4 rounded-lg p-2 text-text-muted hover:bg-hover hover:text-text"
            title="Đóng"
          >
            <X size={22} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-auto bg-surface-tertiary">
          {image && <ImagePreview file={file} />}

          {video && <VideoPreview file={file} />}

          {unsupported && (
            <div className="flex h-full min-h-60 flex-col items-center justify-center p-6 text-center">
              <p className="text-sm font-medium text-text">
                Định dạng này không được hỗ trợ xem trước trực tiếp trong Media.
              </p>
              <p className="mt-1 text-xs text-text-muted">
                Thư viện Media hiện chỉ hỗ trợ xem trước ảnh, GIF và video. Hãy bấm{' '}
                <strong>Tải xuống</strong> để mở tệp.
              </p>
            </div>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border bg-surface px-5 py-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {onDelete && (
              <Button
                type="button"
                variant="danger"
                size="compact"
                disabled={busy}
                onClick={() => onDelete(file)}
                style={LIST_BUTTON_STYLES.danger}
                className="hover:brightness-90"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Xóa
              </Button>
            )}

            <Button
              type="button"
              size="compact"
              disabled={busy}
              onClick={() => onDownload(file)}
              style={LIST_BUTTON_STYLES.info}
              className="hover:brightness-90"
            >
              <Download className="h-3.5 w-3.5" />
              Tải xuống
            </Button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="compact"
            onClick={onClose}
            className="ml-auto"
          >
            Đóng
          </Button>
        </div>
      </div>
    </div>
  );
}
