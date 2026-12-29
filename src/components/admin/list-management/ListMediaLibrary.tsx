'use client';

import { useState } from 'react';
import { Check, Copy, FolderOpen, X } from 'lucide-react';

import type { Media } from '@/types/media.type';
import { ListPagination } from '@/components/admin/list-management/ListPagination';
import { ListSearchFilters } from '@/components/admin/list-management/ListSearchFilters';

interface ListMediaLibraryProps {
  open: boolean;
  loading: boolean;
  items: Media[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onSearch: (keyword: string) => void;
  onClose: () => void;
  onSelect: (media: Media) => void;
}

export default function ListMediaLibrary({
  open,
  loading,
  items,
  page,
  pageSize,
  totalItems,
  totalPages,
  onPageChange,
  onPageSizeChange,
  onSearch,
  onClose,
  onSelect,
}: ListMediaLibraryProps) {
  const [keyword, setKeyword] = useState('');
  const [copiedId, setCopiedId] = useState<number | null>(null);

  if (!open) return null;

  const handleSearch = () => {
    onPageChange(1);
    onSearch(keyword.trim());
  };

  const handleReset = () => {
    setKeyword('');
    onPageChange(1);
    onSearch('');
  };

  const handleCopy = async (media: Media) => {
    try {
      await navigator.clipboard.writeText(media.filePath);
      setCopiedId(media.mediaId);

      window.setTimeout(() => {
        setCopiedId((current) => (current === media.mediaId ? null : current));
      }, 2000);
    } catch {
      console.error('Không thể sao chép URL media.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl shadow-2xl"
        style={{ background: 'var(--surface)' }}
        onClick={(event) => event.stopPropagation()}
      >
        {/* HEADER */}
        <div
          className="flex items-center justify-between border-b px-6 py-4"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="flex items-center gap-2">
            <FolderOpen size={20} style={{ color: 'var(--primary)' }} />

            <h2 className="text-lg font-bold" style={{ color: 'var(--text)' }}>
              Thư viện Media
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 transition-colors hover:bg-[var(--hover)]"
            style={{
              background: 'var(--surface-tertiary)',
              color: 'var(--text-muted)',
            }}
            aria-label="Đóng thư viện media"
          >
            <X size={18} />
          </button>
        </div>

        {/* SEARCH */}
        <div
          className="border-b p-4"
          style={{
            borderColor: 'var(--border)',
            background: 'var(--surface)',
          }}
        >
          <ListSearchFilters
            fields={[]}
            values={{ keyword }}
            onChange={(name, value) => {
              if (name === 'keyword') {
                setKeyword(value);
              }
            }}
            onSearch={handleSearch}
            onReset={handleReset}
            collapsed
            compactFieldName="keyword"
            compactPlaceholder="Nhập tên file ảnh..."
          />
        </div>

        {/* MEDIA GRID */}
        <div
          className="min-h-0 flex-1 overflow-y-auto p-6"
          style={{ background: 'var(--surface-secondary)' }}
        >
          {loading ? (
            <div
              className="flex flex-col items-center justify-center gap-2 py-10"
              style={{ color: 'var(--text-muted)' }}
            >
              <div
                className="h-6 w-6 animate-spin rounded-full border-2 border-t-transparent"
                style={{
                  borderColor: 'var(--primary)',
                  borderTopColor: 'transparent',
                }}
              />

              <span className="text-sm font-medium">Đang tải thư viện...</span>
            </div>
          ) : items.length > 0 ? (
            <div className="grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
              {items.map((media) => (
                <div
                  key={media.mediaId}
                  className="group relative aspect-square overflow-hidden rounded-xl border bg-[var(--surface)] shadow-sm"
                  style={{ borderColor: 'var(--border)' }}
                >
                  {/* IMAGE */}
                  <button
                    type="button"
                    onClick={() => onSelect(media)}
                    className="absolute inset-0 w-full cursor-pointer"
                    title={`Chọn ${media.fileName}`}
                  >
                    <img
                      src={media.filePath}
                      alt={media.fileName}
                      className="h-full w-full object-cover transition-transform group-hover:scale-105"
                    />

                    <span className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/20">
                      <span className="text-xs font-semibold text-white opacity-0 drop-shadow-md transition-opacity group-hover:opacity-100">
                        Chọn
                      </span>
                    </span>
                  </button>

                  {/* COPY BUTTON */}
                  <button
                    type="button"
                    onClick={() => handleCopy(media)}
                    className="absolute right-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-lg bg-black/60 text-white opacity-0 shadow transition-all hover:bg-black/80 group-hover:opacity-100"
                    title="Copy URL ảnh"
                    aria-label={`Copy URL ${media.fileName}`}
                  >
                    {copiedId === media.mediaId ? <Check size={16} /> : <Copy size={16} />}
                  </button>

                  {/* FILE NAME */}
                  <div className="absolute inset-x-0 bottom-0 truncate bg-black/60 px-2 py-1.5 text-center text-[10px] text-white">
                    {media.fileName}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div
              className="rounded-xl border border-dashed py-10 text-center"
              style={{
                background: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--text-muted)',
              }}
            >
              {keyword.trim()
                ? 'Không tìm thấy file ảnh phù hợp.'
                : 'Chưa có file ảnh nào trong thư viện.'}
            </div>
          )}
        </div>

        {/* PAGINATION */}
        <div
          className="border-t px-6 py-3"
          style={{
            borderColor: 'var(--border)',
            background: 'var(--surface)',
          }}
        >
          <ListPagination
            totalItems={totalItems}
            page={page}
            pageSize={pageSize}
            totalPages={totalPages}
            onPageChange={onPageChange}
            onPageSizeChange={onPageSizeChange}
          />
        </div>
      </div>
    </div>
  );
}
