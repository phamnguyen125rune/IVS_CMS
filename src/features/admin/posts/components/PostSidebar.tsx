/* eslint-disable @next/next/no-img-element */

import { LayoutList, Share2 } from 'lucide-react';

import type { PostCategory } from '@/types/category.type';
import type { ReqPostCreateDTO } from '@/types/post.type';
import type { Tag } from '@/types/tag.type';
import { getMediaViewUrl } from '@/utils/media';
import type { PostMediaTarget } from '../hooks/usePostEditor';

import PostFeaturedImageCard from './PostFeaturedImageCard';
import PostTagsField from './PostTagsField';

interface PostSidebarProps {
  formData: ReqPostCreateDTO;
  categories: PostCategory[];
  selectedTags: Tag[];
  filteredTags: Tag[];
  availableTagCount: number;
  tagSearch: string;
  showTagDropdown: boolean;
  featuredImageUrl: string | null;
  uploadingImage: boolean;
  disabled?: boolean;
  onChange: (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => void;
  onTagSearchChange: (value: string) => void;
  onTagDropdownChange: (value: boolean) => void;
  onToggleTag: (tagId: number) => void;
  onCheckbox?: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onImageUpload: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onOpenMedia: (target: PostMediaTarget) => void;
  onRemoveFeatured: () => void;
  onRemoveOg: () => void;
}

export default function PostSidebar({
  formData,
  categories,
  selectedTags,
  filteredTags,
  availableTagCount,
  tagSearch,
  showTagDropdown,
  featuredImageUrl,
  uploadingImage,
  disabled = false,
  onChange,
  onTagSearchChange,
  onTagDropdownChange,
  onToggleTag,
  onCheckbox,
  onImageUpload,
  onOpenMedia,
  onRemoveFeatured,
  onRemoveOg,
}: PostSidebarProps) {
  return (
    <div className="space-y-5 xl:col-span-4">
      {/* ================= PHÂN LOẠI ================= */}
      <section
        className="rounded-2xl border p-5 shadow-sm"
        style={{
          background: 'var(--surface)',
          borderColor: 'var(--border)',
        }}
      >
        <div
          className="mb-4 flex items-center gap-2 border-b pb-2"
          style={{ borderColor: 'var(--border)' }}
        >
          <LayoutList size={16} style={{ color: 'var(--text-secondary)' }} />
          <h2 className="text-sm font-bold" style={{ color: 'var(--text)' }}>
            Phân loại
          </h2>
        </div>

        <div className="space-y-5">
          <div>
            <label
              className="mb-1.5 block text-xs font-semibold"
              style={{ color: 'var(--text-secondary)' }}
            >
              Danh mục chính
            </label>

            <select
              name="categoryId"
              value={formData.categoryId}
              onChange={onChange}
              disabled={disabled}
              className="w-full cursor-pointer rounded-xl border px-3.5 py-2 text-sm outline-none transition-colors focus:border-[var(--primary)]"
              style={{
                background: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
            >
              <option value={0} disabled>
                -- Chọn danh mục --
              </option>
              {categories.map((category) => (
                <option key={category.categoryId} value={category.categoryId}>
                  {category.categoryName}
                </option>
              ))}
            </select>
          </div>

          <PostTagsField
            selectedTags={selectedTags}
            filteredTags={filteredTags}
            availableTagCount={availableTagCount}
            tagSearch={tagSearch}
            showTagDropdown={showTagDropdown}
            disabled={disabled}
            onTagSearchChange={onTagSearchChange}
            onTagDropdownChange={onTagDropdownChange}
            onToggleTag={onToggleTag}
          />

          <label
            className="flex cursor-pointer items-center gap-2 pt-1 text-xs font-semibold"
            style={{ color: 'var(--text-secondary)' }}
          >
            <input
              type="checkbox"
              name="allowComments"
              checked={formData.allowComments ?? true}
              onChange={onCheckbox}
              disabled={disabled}
              className="h-4 w-4 rounded"
              style={{ accentColor: 'var(--primary)' }}
            />
            Cho phép bình luận
          </label>
        </div>
      </section>

      <PostFeaturedImageCard
        featuredImageUrl={featuredImageUrl}
        uploadingImage={uploadingImage}
        disabled={disabled}
        onImageUpload={onImageUpload}
        onOpenLibrary={() => onOpenMedia('featured')}
        onRemove={onRemoveFeatured}
      />

      {/* ================= SOCIAL / OG ================= */}
      <section
        className="rounded-2xl border p-5 shadow-sm"
        style={{
          background: 'var(--surface)',
          borderColor: 'var(--border)',
        }}
      >
        <div
          className="mb-3 flex items-center gap-2 border-b pb-2"
          style={{ borderColor: 'var(--border)' }}
        >
          <Share2 size={16} className="text-violet-600" />
          <h2 className="text-sm font-bold" style={{ color: 'var(--text)' }}>
            Mạng xã hội (OG)
          </h2>
        </div>

        <div className="space-y-3">
          <div>
            <label
              className="mb-1 block text-[11px] font-semibold"
              style={{ color: 'var(--text-secondary)' }}
            >
              Tiêu đề
            </label>
            <input
              type="text"
              name="ogTitle"
              value={formData.ogTitle || ''}
              onChange={onChange}
              disabled={disabled}
              placeholder="Tiêu đề khi share FB/Zalo..."
              className="w-full rounded-lg border px-3 py-1.5 text-xs outline-none transition-colors focus:border-violet-500"
              style={{
                background: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
            />
          </div>

          <div>
            <label
              className="mb-1 block text-[11px] font-semibold"
              style={{ color: 'var(--text-secondary)' }}
            >
              Mô tả
            </label>
            <textarea
              name="ogDescription"
              value={formData.ogDescription || ''}
              onChange={onChange}
              disabled={disabled}
              rows={2}
              placeholder="Mô tả ngắn..."
              className="w-full resize-none rounded-lg border px-3 py-1.5 text-xs outline-none transition-colors focus:border-violet-500"
              style={{
                background: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
            />
          </div>

          <div>
            <label
              className="mb-1.5 block text-[11px] font-semibold"
              style={{ color: 'var(--text-secondary)' }}
            >
              Ảnh chia sẻ
            </label>

            {formData.ogImageId ? (
              <div className="space-y-2">
                <img
                  src={getMediaViewUrl(formData.ogImageId)}
                  alt="Ảnh chia sẻ bài viết"
                  className="aspect-video w-full rounded-xl border object-cover"
                  style={{ borderColor: 'var(--border)' }}
                />

                <div className="flex gap-3">
                  <button
                    type="button"
                    className="text-xs font-semibold transition-colors hover:opacity-80"
                    style={{ color: 'var(--primary)' }}
                    onClick={() => onOpenMedia('og')}
                    disabled={disabled}
                  >
                    Đổi ảnh
                  </button>
                  <button
                    type="button"
                    className="text-xs font-semibold transition-colors hover:opacity-80"
                    style={{ color: 'var(--error)' }}
                    onClick={onRemoveOg}
                    disabled={disabled}
                  >
                    Dùng ảnh đại diện
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onOpenMedia('og')}
                disabled={disabled}
                className="w-full rounded-xl border border-dashed px-3 py-2 text-xs font-medium transition-colors hover:bg-[var(--hover)]"
                style={{
                  borderColor: 'var(--border)',
                  color: 'var(--text-muted)',
                }}
              >
                Chọn ảnh OG riêng (mặc định dùng ảnh đại diện)
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
