/* eslint-disable @next/next/no-img-element */

import { Image as ImageIcon, UploadCloud } from 'lucide-react';

interface PostFeaturedImageCardProps {
  featuredImageUrl: string | null;
  uploadingImage: boolean;
  disabled?: boolean;
  onImageUpload: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onOpenLibrary: () => void;
  onRemove: () => void;
}

export default function PostFeaturedImageCard({
  featuredImageUrl,
  uploadingImage,
  disabled = false,
  onImageUpload,
  onOpenLibrary,
  onRemove,
}: PostFeaturedImageCardProps) {
  return (
    <section
      className="rounded-2xl border p-5 shadow-sm"
      style={{
        background: 'var(--surface)',
        borderColor: 'var(--border)',
      }}
    >
      <div
        className="mb-4 flex items-center justify-between border-b pb-2"
        style={{ borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-2">
          <ImageIcon size={16} style={{ color: 'var(--text-secondary)' }} />
          <h2 className="text-sm font-bold" style={{ color: 'var(--text)' }}>
            Ảnh đại diện
          </h2>
        </div>

        {featuredImageUrl && (
          <button
            type="button"
            onClick={onRemove}
            disabled={disabled}
            className="text-xs transition-colors hover:underline"
            style={{ color: 'var(--error)' }}
          >
            Xóa
          </button>
        )}
      </div>

      {featuredImageUrl ? (
        <img
          src={featuredImageUrl}
          alt="Ảnh đại diện bài viết"
          className="mb-2 aspect-video w-full rounded-xl border object-cover"
          style={{ borderColor: 'var(--border)' }}
        />
      ) : (
        <div
          className="mb-2 flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-3 py-6 text-center"
          style={{
            background: 'var(--surface-secondary)',
            borderColor: 'var(--border)',
          }}
        >
          <UploadCloud size={24} style={{ color: 'var(--text-muted)' }} />

          <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            Chọn ảnh cho bài viết
          </span>

          <div className="mt-1 flex gap-2">
            <label
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-opacity hover:opacity-90 ${disabled ? 'pointer-events-none opacity-50' : ''}`}
              style={{
                background: 'var(--primary)',
                color: 'var(--primary-foreground)',
              }}
            >
              Tải lên
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={onImageUpload}
                disabled={disabled || uploadingImage}
              />
            </label>

            <button
              type="button"
              onClick={onOpenLibrary}
              disabled={disabled}
              className="rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-[var(--hover)]"
              style={{
                background: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--text-secondary)',
              }}
            >
              Thư viện
            </button>
          </div>
        </div>
      )}

      {uploadingImage && (
        <p
          className="mt-2 animate-pulse text-center text-xs font-semibold"
          style={{ color: 'var(--primary)' }}
        >
          Đang tải lên...
        </p>
      )}
    </section>
  );
}
