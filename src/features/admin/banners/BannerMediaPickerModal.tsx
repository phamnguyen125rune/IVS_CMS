'use client';

/* eslint-disable @next/next/no-img-element */

import React, { useEffect, useState, useCallback } from 'react';
import { X, Search, Loader2, Image as ImageIcon, RefreshCw } from 'lucide-react';
import type { Media } from '@/types/media.type';
import { homeSettingService, resolveMediaUrl } from '@/services/home-setting.service';

interface BannerMediaPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (imageUrl: string, media: Media) => void;
  title?: string;
}

export default function BannerMediaPickerModal({
  isOpen,
  onClose,
  onSelect,
  title = 'Chọn ảnh từ thư viện Media',
}: BannerMediaPickerModalProps) {
  const [mediaList, setMediaList] = useState<Media[]>([]);
  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [failedIds, setFailedIds] = useState<Record<number, boolean>>({});

  const loadMedia = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const list = await homeSettingService.getMediaImages(keyword);
      setMediaList(list);
    } catch (err: unknown) {
      const msg =
        err instanceof Error && err.message ? err.message : 'Không tải được thư viện Media.';
      setError(msg);
      setMediaList([]);
    } finally {
      setLoading(false);
    }
  }, [keyword]);

  useEffect(() => {
    if (!isOpen) return;
    void loadMedia();
  }, [isOpen, loadMedia]);

  if (!isOpen) return null;

  const isExternalUrl = (path: string | undefined) => /^https?:\/\//i.test((path || '').trim());
  const validImages = mediaList.filter((m) => isExternalUrl(m.filePath));
  const legacyLocalCount = mediaList.length - validImages.length;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[85vh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden"
        style={{
          background: 'var(--surface)',
          borderColor: 'var(--border)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between px-6 py-4 border-b"
          style={{
            background: 'var(--surface-secondary)',
            borderColor: 'var(--border)',
          }}
        >
          <div>
            <h3 className="text-base font-bold" style={{ color: 'var(--text)' }}>
              {title}
            </h3>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              Tái sử dụng ảnh có sẵn trên Cloudinary để tiết kiệm dung lượng gói Free.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg transition-colors hover:opacity-80"
            style={{ background: 'var(--surface)', color: 'var(--text-secondary)' }}
            aria-label="Đóng"
          >
            <X size={18} />
          </button>
        </div>

        <div
          className="px-6 py-3 border-b flex items-center gap-2"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="relative flex-1">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2"
              style={{ color: 'var(--text-muted)' }}
            />
            <input
              type="text"
              spellCheck={false}
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm theo tên file ảnh..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border text-xs outline-none"
              style={{
                background: 'var(--surface-secondary)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
            />
          </div>
          <button
            type="button"
            onClick={() => void loadMedia()}
            className="p-2 rounded-xl border hover:opacity-80"
            style={{
              background: 'var(--surface-secondary)',
              borderColor: 'var(--border)',
              color: 'var(--text-secondary)',
            }}
            title="Làm mới"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div
              className="py-16 flex flex-col items-center justify-center text-sm gap-2"
              style={{ color: 'var(--text-muted)' }}
            >
              <Loader2 size={22} className="animate-spin" />
              Đang tải thư viện ảnh...
            </div>
          ) : error ? (
            <div
              className="py-12 text-center text-sm rounded-xl border"
              style={{
                color: 'var(--error)',
                borderColor: 'var(--error-light)',
                background: 'var(--error-light)',
              }}
            >
              {error}
            </div>
          ) : validImages.length === 0 ? (
            <div
              className="py-16 flex flex-col items-center justify-center text-sm gap-2 text-center"
              style={{ color: 'var(--text-muted)' }}
            >
              <ImageIcon size={28} />
              <span>Chưa có hình ảnh hợp lệ (Cloudinary/URL) trong thư viện Media.</span>
              {legacyLocalCount > 0 && (
                <span className="text-xs opacity-80">
                  (Đã bỏ qua {legacyLocalCount} ảnh cũ lưu local không còn tương thích Cloudinary.)
                </span>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {validImages.map((media) => {
                  const resolvedUrl = resolveMediaUrl(media);
                  const isFailed = Boolean(failedIds[media.mediaId]);
                  return (
                    <button
                      key={media.mediaId}
                      type="button"
                      onClick={() => {
                        onSelect(resolvedUrl, media);
                        onClose();
                      }}
                      className="group text-left rounded-xl border overflow-hidden transition-all hover:border-blue-500 hover:shadow-md"
                      style={{
                        background: 'var(--surface-secondary)',
                        borderColor: 'var(--border)',
                      }}
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100 flex items-center justify-center">
                        {isFailed ? (
                          <div className="flex flex-col items-center justify-center gap-1 p-3 text-slate-400">
                            <ImageIcon size={24} />
                            <span className="text-[10px]">Không tải được ảnh</span>
                          </div>
                        ) : (
                          <img
                            src={resolvedUrl}
                            alt={media.fileName}
                            onError={() =>
                              setFailedIds((prev) => ({ ...prev, [media.mediaId]: true }))
                            }
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        )}
                      </div>
                      <div
                        className="px-2.5 py-2 text-[11px] font-medium truncate"
                        style={{ color: 'var(--text)' }}
                        title={media.fileName}
                      >
                        {media.fileName}
                      </div>
                    </button>
                  );
                })}
              </div>
              {legacyLocalCount > 0 && (
                <p className="text-[11px] text-center" style={{ color: 'var(--text-muted)' }}>
                  * Đã ẩn {legacyLocalCount} ảnh cũ lưu local (<code>uploads/...</code>) vì hệ
                  thống đã chuyển sang Cloudinary.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
