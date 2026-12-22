'use client';

/* eslint-disable @next/next/no-img-element */

import { useRef, useState } from 'react';
import { FolderOpen, Image as ImageIcon, Loader2, Trash2, Upload } from 'lucide-react';
import { Button, Modal, useToast } from '@/components/ui';
import { apiFetch } from '@/utils/api-client';

export interface MediaPickerItem {
  mediaId: number;
  fileName: string;
  filePath: string;
  mimeType?: string;
  fileType?: string;
}

function isSafeImageUrl(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim().toLowerCase();
  return (
    (trimmed.startsWith('/') && !trimmed.startsWith('//')) ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://')
  );
}

interface ImagePickerProps {
  label: string;
  value?: string | null;
  onChange: (url: string) => void;
  placeholder?: string;
  disabled?: boolean;
  aspectClass?: string;
  invalidUrlMessage?: string;
}

/** Shared image input supporting direct URL, Media Library picker, and Cloudinary upload. */
export default function ImagePicker({
  label,
  value,
  onChange,
  placeholder = 'https://... hoặc /images/...',
  disabled = false,
  aspectClass = 'h-28',
  invalidUrlMessage = 'Đường dẫn ảnh không hợp lệ (chỉ hỗ trợ http://, https:// hoặc /...).',
}: ImagePickerProps) {
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [uploading, setUploading] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [libraryItems, setLibraryItems] = useState<MediaPickerItem[]>([]);
  const [keyword, setKeyword] = useState('');

  const fetchLibrary = async (kw: string) => {
    try {
      setLibraryLoading(true);
      const params = new URLSearchParams({ fileType: 'image' });
      if (kw.trim()) params.append('keyword', kw.trim());
      // MediaController returns raw ResMediaDTO[] (not wrapped in RestResponse)
      const list = await apiFetch<MediaPickerItem[]>(`/api/v1/media?${params.toString()}`);
      setLibraryItems(Array.isArray(list) ? list : []);
    } catch {
      toast.error('Không thể tải thư viện Media (kiểm tra quyền media:VIEW).');
      setLibraryItems([]);
    } finally {
      setLibraryLoading(false);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      setUploading(true);
      const formData = new FormData();
      formData.append('file', file);
      const uploaded = await apiFetch<MediaPickerItem>('/api/v1/media/upload', {
        method: 'POST',
        body: formData,
      });
      if (uploaded?.filePath) {
        onChange(uploaded.filePath);
        toast.success('Đã tải ảnh lên thành công.');
      } else {
        toast.error('Phản hồi tải ảnh không hợp lệ.');
      }
    } catch {
      toast.error('Không thể tải ảnh lên (kiểm tra quyền media:CREATE và dung lượng file).');
    } finally {
      setUploading(false);
    }
  };

  const previewable = isSafeImageUrl(value);

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-text">{label}</label>

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          placeholder={placeholder}
          className="flex-1 rounded-xl border border-border bg-surface px-3 py-2 text-sm text-text outline-none transition-colors placeholder:text-text-placeholder focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
        />

        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            disabled={disabled || uploading}
            onClick={() => fileInputRef.current?.click()}
          >
            {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
            Tải lên
          </Button>

          <Button
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={() => {
              setLibraryOpen(true);
              fetchLibrary('');
            }}
          >
            <FolderOpen size={14} />
            Media
          </Button>

          {value && !disabled && (
            <button
              type="button"
              onClick={() => onChange('')}
              title="Xóa ảnh"
              className="rounded-lg border border-border p-2 text-error transition-colors hover:bg-error-light"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleUpload}
      />

      {previewable ? (
        <div
          className={`relative ${aspectClass} w-full overflow-hidden rounded-xl border border-border bg-surface-tertiary`}
        >
          <img src={value!} alt={label} className="h-full w-full object-cover" />
        </div>
      ) : (
        value && <p className="text-xs text-error">{invalidUrlMessage}</p>
      )}

      <Modal
        open={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        title="Chọn ảnh từ Thư viện Media"
        size="lg"
      >
        <div className="space-y-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchLibrary(keyword)}
              placeholder="Tìm tên ảnh..."
              className="flex-1 rounded-xl border border-border bg-surface px-3 py-2 text-sm text-text outline-none focus:border-primary"
            />
            <Button onClick={() => fetchLibrary(keyword)}>Tìm</Button>
          </div>

          {libraryLoading ? (
            <div className="py-12 text-center text-sm text-text-muted">
              Đang tải thư viện ảnh...
            </div>
          ) : libraryItems.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-12 text-center text-sm text-text-muted">
              <ImageIcon size={28} />
              Không tìm thấy hình ảnh nào trong thư viện.
            </div>
          ) : (
            <div className="grid max-h-[55vh] grid-cols-2 gap-3 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4">
              {libraryItems.map((media) => (
                <button
                  key={media.mediaId}
                  type="button"
                  onClick={() => {
                    onChange(media.filePath);
                    setLibraryOpen(false);
                  }}
                  className="group overflow-hidden rounded-xl border border-border bg-surface-secondary text-left transition-all hover:ring-2 hover:ring-primary"
                >
                  <div className="aspect-square overflow-hidden bg-surface-tertiary">
                    <img
                      src={media.filePath}
                      alt={media.fileName}
                      className="h-full w-full object-cover transition-transform group-hover:scale-105"
                    />
                  </div>
                  <div
                    className="truncate px-2 py-1.5 text-xs text-text-secondary"
                    title={media.fileName}
                  >
                    {media.fileName}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
