import { useEffect, useRef } from 'react';
import { Tags, X } from 'lucide-react';

import type { Tag } from '@/types/tag.type';

interface PostTagsFieldProps {
  selectedTags: Tag[];
  filteredTags: Tag[];
  availableTagCount: number;
  tagSearch: string;
  showTagDropdown: boolean;
  disabled?: boolean;
  onTagSearchChange: (value: string) => void;
  onTagDropdownChange: (value: boolean) => void;
  onToggleTag: (tagId: number) => void;
}

export default function PostTagsField({
  selectedTags,
  filteredTags,
  availableTagCount,
  tagSearch,
  showTagDropdown,
  disabled = false,
  onTagSearchChange,
  onTagDropdownChange,
  onToggleTag,
}: PostTagsFieldProps) {
  const blurTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (blurTimerRef.current !== null) {
        window.clearTimeout(blurTimerRef.current);
      }
    };
  }, []);

  const handleBlur = () => {
    if (blurTimerRef.current !== null) {
      window.clearTimeout(blurTimerRef.current);
    }
    blurTimerRef.current = window.setTimeout(() => onTagDropdownChange(false), 200);
  };

  return (
    <div>
      <label
        className="mb-2 flex items-center gap-1.5 text-xs font-semibold"
        style={{ color: 'var(--text-secondary)' }}
      >
        <Tags size={13} />
        Thẻ bài viết (Tags)
      </label>

      {selectedTags.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-2">
          {selectedTags.map((tag) => (
            <span
              key={tag.tagId}
              className="flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium"
              style={{
                background: 'var(--primary-light)',
                color: 'var(--primary-text)',
                borderColor: 'var(--primary-soft)',
              }}
            >
              {tag.tagName}

              <button
                type="button"
                onClick={() => onToggleTag(tag.tagId)}
                disabled={disabled}
                className="transition-colors hover:text-[var(--error)]"
                style={{ color: 'var(--primary-text)' }}
                title="Gỡ thẻ"
                aria-label={`Gỡ thẻ ${tag.tagName}`}
              >
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="relative">
        <input
          type="text"
          value={tagSearch}
          onChange={(event) => onTagSearchChange(event.target.value)}
          disabled={disabled}
          onFocus={() => onTagDropdownChange(true)}
          onBlur={handleBlur}
          placeholder="Tìm và chọn thẻ..."
          className="w-full rounded-xl border px-3.5 py-2 text-sm outline-none transition-colors placeholder:text-[var(--text-placeholder)] focus:border-[var(--primary)]"
          style={{
            background: 'var(--surface)',
            borderColor: 'var(--border)',
            color: 'var(--text)',
          }}
        />

        {showTagDropdown && (
          <div
            className="absolute z-10 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border shadow-lg"
            style={{
              background: 'var(--surface)',
              borderColor: 'var(--border)',
            }}
          >
            {filteredTags.length > 0 ? (
              filteredTags.map((tag) => (
                <button
                  key={tag.tagId}
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    onToggleTag(tag.tagId);
                    onTagSearchChange('');
                  }}
                  disabled={disabled}
                  className="flex w-full items-center justify-between px-4 py-2 text-left text-sm transition-colors hover:bg-[var(--hover)]"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <span>{tag.tagName}</span>
                  <span className="font-mono text-[10px]" style={{ color: 'var(--text-muted)' }}>
                    #{tag.slug}
                  </span>
                </button>
              ))
            ) : (
              <div
                className="bg-[var(--surface-secondary)] px-4 py-3 text-center text-sm italic"
                style={{ color: 'var(--text-muted)' }}
              >
                {availableTagCount === 0
                  ? 'Hệ thống chưa có thẻ nào.'
                  : 'Không tìm thấy thẻ phù hợp.'}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
