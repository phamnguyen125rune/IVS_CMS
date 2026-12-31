'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { FolderOpen, Loader2, Trash2, Upload } from 'lucide-react';
import { Button, useToast } from '@/components/ui';
import ListMediaLibrary from '@/components/admin/list-management/ListMediaLibrary';
import type { Media } from '@/types/media.type';
export type MediaPickerItem = Media;
import { apiFetch } from '@/utils/api-client';

interface ImagePickerProps {
  label: string;
  value?: string | null;
  onChange: (url: string) => void;
  placeholder?: string;
  disabled?: boolean;
  aspectClass?: string;
  invalidUrlMessage?: string;
}

interface MediaListResponse {
  result?: Media[];
  data?: Media[];
  meta?: {
    page?: number;
    size?: number;
    total?: number;
    pages?: number;
  };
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

  // Media library
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [libraryItems, setLibraryItems] = useState<Media[]>([]);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [keyword, setKeyword] = useState('');

  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Load media theo trang hiện tại
  const fetchLibrary = useCallback(async () => {
    try {
      setLibraryLoading(true);

      const params = new URLSearchParams({
        fileType: 'image',
        page: String(page),
        size: String(pageSize),
      });

      if (keyword.trim()) {
        params.set('keyword', keyword.trim());
      }

      const response = await apiFetch<MediaListResponse | Media[]>(
        `/api/v1/media?${params.toString()}`
      );

      const items = Array.isArray(response) ? response : (response?.result ?? response?.data ?? []);

      const meta = Array.isArray(response) ? undefined : response.meta;

      setLibraryItems(items);

      setTotalItems(meta?.total ?? items.length);

      setTotalPages(
        meta?.pages ?? Math.max(1, Math.ceil((meta?.total ?? items.length) / pageSize))
      );
    } catch (error) {
      console.error('Load Media Library failed:', error);

      toast.error('Không thể tải thư viện Media.');

      setLibraryItems([]);
      setTotalItems(0);
      setTotalPages(1);
    } finally {
      setLibraryLoading(false);
    }
  }, [page, pageSize, keyword, toast]);

  // Tự tải lại khi mở thư viện, chuyển trang, đổi page size hoặc tìm kiếm
  useEffect(() => {
    if (!libraryOpen) return;

    fetchLibrary();
  }, [libraryOpen, fetchLibrary]);

  const openLibrary = () => {
    setKeyword('');
    setPage(1);
    setLibraryOpen(true);
  };

  const handleSelectMedia = (media: Media) => {
    onChange(media.filePath);
    setLibraryOpen(false);
  };

  // Upload ảnh
  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];

    e.target.value = '';

    if (!file) return;

    try {
      setUploading(true);

      const formData = new FormData();
      formData.append('file', file);

      const uploaded = await apiFetch<Media>('/api/v1/media/upload', {
        method: 'POST',
        body: formData,
      });

      if (uploaded?.filePath) {
        onChange(uploaded.filePath);
        toast.success('Đã tải ảnh lên thành công.');
      } else {
        toast.error('Phản hồi tải ảnh không hợp lệ.');
      }
    } catch (error) {
      console.error('Upload image failed:', error);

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

          <Button variant="outline" size="sm" disabled={disabled} onClick={openLibrary}>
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

      {/* Media Library */}
      <ListMediaLibrary
        open={libraryOpen}
        loading={libraryLoading}
        items={libraryItems}
        page={page}
        pageSize={pageSize}
        totalItems={totalItems}
        totalPages={totalPages}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
        onSearch={(search) => {
          setKeyword(search);
          setPage(1);
        }}
        onClose={() => setLibraryOpen(false)}
        onSelect={handleSelectMedia}
      />
    </div>
  );
}
