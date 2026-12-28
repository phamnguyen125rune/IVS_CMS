'use client';

import { useState } from 'react';
import { FolderOpen, Search, X } from 'lucide-react';

import type { Media } from '@/types/collaborator.type';

interface Props {
  mediaList: Media[];
  loading: boolean;
  keyword: string;
  page: number;
  pageSize: number;
  pageSizeOptions: number[];
  total: number;
  totalPages: number;
  onKeywordChange: (value: string) => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  onClose: () => void;
  onSelect: (media: Media) => void;
}

export default function CollaboratorMediaModal({
  mediaList,
  loading,
  keyword,
  page,
  pageSize,
  pageSizeOptions,
  total,
  totalPages,
  onKeywordChange,
  onPageChange,
  onPageSizeChange,
  onClose,
  onSelect,
}: Props) {
  const [searchInput, setSearchInput] = useState(keyword);

  const handleSearch = () => {
    const value = searchInput.trim();

    if (value === keyword.trim()) return;

    onKeywordChange(value);
  };

  const handleClearSearch = () => {
    setSearchInput('');

    if (keyword.trim() !== '') {
      onKeywordChange('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl shadow-2xl"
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
            <div>
              <h2 className="text-lg font-bold" style={{ color: 'var(--text)' }}>
                Thư viện Media
              </h2>
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                Chọn hình ảnh có sẵn trong thư viện
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 transition-colors hover:bg-[var(--hover)]"
            style={{
              background: 'var(--surface-tertiary)',
              color: 'var(--text-muted)',
            }}
            aria-label="Đóng thư viện Media"
          >
            <X size={18} />
          </button>
        </div>

        {/* SEARCH + PAGE SIZE */}
        <div
          className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between"
          style={{ borderColor: 'var(--border)' }}
        >
          <form
            className="relative flex-1"
            onSubmit={(event) => {
              event.preventDefault();
              handleSearch();
            }}
          >
            <input
              type="text"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Tìm kiếm theo tên ảnh..."
              className="w-full rounded-lg border py-2 pl-10 pr-10 text-sm outline-none"
              style={{
                background: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
            />

            <button
              type="submit"
              disabled={loading}
              className="absolute left-3 top-1/2 flex -translate-y-1/2 items-center justify-center disabled:opacity-40"
              style={{ color: 'var(--text-muted)' }}
              aria-label="Tìm kiếm ảnh"
              title="Tìm kiếm"
            >
              <Search size={18} />
            </button>

            {searchInput && (
              <button
                type="button"
                onClick={handleClearSearch}
                disabled={loading}
                className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center justify-center disabled:opacity-40"
                style={{ color: 'var(--text-muted)' }}
                aria-label="Xóa tìm kiếm"
                title="Xóa"
              >
                <X size={16} />
              </button>
            )}
          </form>

          <div className="flex items-center gap-2 text-sm">
            <span style={{ color: 'var(--text-muted)' }}>Hiển thị</span>

            <select
              value={pageSize}
              onChange={(event) => onPageSizeChange(Number(event.target.value))}
              className="rounded-lg border px-2 py-2 outline-none"
              style={{
                background: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>

            <span style={{ color: 'var(--text-muted)' }}>ảnh/trang</span>
          </div>
        </div>

        {/* CONTENT */}
        <div
          className="min-h-[250px] flex-1 overflow-y-auto p-6"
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
          ) : mediaList.length > 0 ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {mediaList.map((media) => (
                <button
                  type="button"
                  key={media.mediaId}
                  onClick={() => onSelect(media)}
                  className="group overflow-hidden rounded-xl border text-left shadow-sm transition-all hover:ring-2 hover:ring-[var(--primary)]"
                  style={{
                    background: 'var(--surface)',
                    borderColor: 'var(--border)',
                  }}
                  title={media.fileName}
                >
                  <div className="aspect-square overflow-hidden">
                    <img
                      src={media.filePath}
                      alt={media.fileName}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                    />
                  </div>

                  <div className="border-t px-3 py-2.5" style={{ borderColor: 'var(--border)' }}>
                    <p
                      className="truncate text-xs font-medium"
                      style={{ color: 'var(--text)' }}
                      title={media.fileName}
                    >
                      {media.fileName}
                    </p>
                  </div>
                </button>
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
                ? 'Không tìm thấy ảnh phù hợp.'
                : 'Chưa có file ảnh nào trong thư viện.'}
            </div>
          )}
        </div>

        {/* FOOTER + PAGINATION */}
        <div
          className="flex flex-col gap-3 border-t px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
          style={{
            borderColor: 'var(--border)',
            background: 'var(--surface)',
          }}
        >
          <span className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Tổng cộng {total} ảnh
          </span>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={loading || page <= 1}
              onClick={() => onPageChange(page - 1)}
              className="rounded-lg border px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
              style={{
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
            >
              Trước
            </button>

            <span className="min-w-[90px] text-center text-sm" style={{ color: 'var(--text)' }}>
              Trang {page}/{totalPages}
            </span>

            <button
              type="button"
              disabled={loading || page >= totalPages}
              onClick={() => onPageChange(page + 1)}
              className="rounded-lg border px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
              style={{
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
            >
              Sau
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
