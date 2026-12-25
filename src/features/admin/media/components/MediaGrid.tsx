'use client';

import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

import { Media } from '@/types/media.type';
import MediaCard from './MediaCard';

import '@/features/admin/media/styles/MediaGrid.css';

interface MediaGridProps {
  groups: [string, Media[]][];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;

  onPageChange: (page: number) => Promise<void>;
  onPageSizeChange: (size: number) => Promise<void>;

  paginationDisabled?: boolean;

  onPreview: (item: Media) => void;
  onDownload: (item: Media) => void;
  onDelete: (id: number) => void;
}

const PAGE_SIZE_OPTIONS = [5, 10, 20, 50, 100];

export default function MediaGrid({
  groups,
  page,
  pageSize,
  total,
  totalPages,
  onPageChange,
  onPageSizeChange,
  paginationDisabled = false,
  onPreview,
  onDownload,
  onDelete,
}: MediaGridProps) {
  const startItem = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, total);

  return (
    <div className="cms-media-grid">
      {groups.length === 0 ? (
        <div className="cms-media-grid__empty">Không có file nào</div>
      ) : (
        groups.map(([date, items]) => (
          <div key={date} className="cms-media-grid__group">
            <h2 className="cms-media-grid__title">{date}</h2>

            <div className="cms-media-grid__items">
              {items.map((item) => (
                <MediaCard
                  key={item.mediaId}
                  item={item}
                  onPreview={onPreview}
                  onDownload={onDownload}
                  onDelete={onDelete}
                />
              ))}
            </div>
          </div>
        ))
      )}

      <div className="cms-media-grid__pagination">
        <div className="cms-media-grid__pagination-info">
          <span className="cms-media-grid__count">
            Hiển thị{' '}
            <strong>
              {startItem}–{endItem}
            </strong>{' '}
            trong <strong>{total}</strong> file
          </span>

          <label className="cms-media-grid__page-size">
            <span>Số file:</span>

            <select
              value={pageSize}
              onChange={(event) => void onPageSizeChange(Number(event.target.value))}
              disabled={paginationDisabled}
              aria-label="Số file trên mỗi trang Grid"
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="cms-media-grid__pagination-controls">
          <button
            type="button"
            className="cms-media-grid__page-button"
            onClick={() => void onPageChange(1)}
            disabled={paginationDisabled || page <= 1 || totalPages === 0}
            title="Trang đầu"
            aria-label="Trang đầu"
          >
            <ChevronsLeft size={18} />
          </button>

          <button
            type="button"
            className="cms-media-grid__page-button"
            onClick={() => void onPageChange(page - 1)}
            disabled={paginationDisabled || page <= 1 || totalPages === 0}
            title="Trang trước"
            aria-label="Trang trước"
          >
            <ChevronLeft size={18} />
          </button>

          <span className="cms-media-grid__page-current">
            Trang <strong>{total === 0 ? 0 : page}</strong> / {totalPages}
          </span>

          <button
            type="button"
            className="cms-media-grid__page-button"
            onClick={() => void onPageChange(page + 1)}
            disabled={paginationDisabled || page >= totalPages || totalPages === 0}
            title="Trang sau"
            aria-label="Trang sau"
          >
            <ChevronRight size={18} />
          </button>

          <button
            type="button"
            className="cms-media-grid__page-button"
            onClick={() => void onPageChange(totalPages)}
            disabled={paginationDisabled || page >= totalPages || totalPages === 0}
            title="Trang cuối"
            aria-label="Trang cuối"
          >
            <ChevronsRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
