'use client';

import { Download, X } from 'lucide-react';
import { Media } from '@/types/media.type';

import {
  getFileName,
  getFileTypeLabel,
  isExcel,
  isImage,
  isPdf,
  isVideo,
  isWord,
} from '@/features/admin/media/utils/media-file';

import { formatDate, formatFileSize } from '@/features/admin/media/utils/media-format';

import ImagePreview from './ImagePreview';
import PdfPreview from './PdfPreview';
import WordPreview from './WordPreview';
import ExcelPreview from './ExcelPreview';
import UnsupportedPreview from './UnsupportedPreview';
import VideoPreview from './VideoPreview';

interface MediaPreviewProps {
  file: Media;
  onClose: () => void;
  onDownload: (file: Media) => void;
}

export default function MediaPreview({ file, onClose, onDownload }: MediaPreviewProps) {
  const image = isImage(file);
  const pdf = isPdf(file);
  const word = isWord(file);
  const excel = isExcel(file);
  const video = isVideo(file);

  const unsupported = !image && !pdf && !word && !excel && !video;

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

          {pdf && <PdfPreview file={file} onDownload={onDownload} />}

          {word && <WordPreview file={file} onDownload={onDownload} />}

          {excel && <ExcelPreview file={file} onDownload={onDownload} />}

          {video && <VideoPreview file={file} />}

          {unsupported && (
            <UnsupportedPreview file={file} onDownload={onDownload} />
          )}
        </div>

        <div className="flex shrink-0 justify-end gap-3 border-t border-border bg-surface px-5 py-4">
          <button
            type="button"
            onClick={() => onDownload(file)}
            className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium text-text-secondary hover:bg-hover"
          >
            <Download size={16} />
            Tải xuống
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-dark-background px-4 py-2 text-sm font-medium text-dark-text hover:bg-dark-surface"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
