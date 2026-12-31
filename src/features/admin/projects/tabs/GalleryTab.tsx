'use client';

/* eslint-disable @next/next/no-img-element */

import { useState } from 'react';
import { Check, FolderOpen, Image as ImageIcon, Plus, Trash2 } from 'lucide-react';
import {
  ClientPageEmptyState,
  ClientPageSectionCard,
  LIST_BUTTON_STYLES,
} from '@/components/admin/client-page-management';
import { Button, Input, Modal, Select, useToast } from '@/components/ui';
import ImagePicker, { type MediaPickerItem } from '@/components/shared/ImagePicker';
import ReorderButtons from '@/components/shared/ReorderButtons';
import { createItemId } from '@/features/projects/project.constants';
import { apiFetch } from '@/utils/api-client';
import type { ProjectGalleryItem, ProjectSettings } from '@/types/project.type';

interface GalleryTabProps {
  settings: ProjectSettings;
  items: ProjectGalleryItem[];
  disabled?: boolean;
  onPatchSettings: (patch: Partial<ProjectSettings>) => void;
  onChange: (items: ProjectGalleryItem[]) => void;
}

export default function GalleryTab({
  settings,
  items,
  disabled = false,
  onPatchSettings,
  onChange,
}: GalleryTabProps) {
  const toast = useToast();
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [libraryItems, setLibraryItems] = useState<MediaPickerItem[]>([]);
  const [selectedPaths, setSelectedPaths] = useState<string[]>([]);
  const [keyword, setKeyword] = useState('');

  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  };

  const fetchLibrary = async (kw: string) => {
    try {
      setLibraryLoading(true);
      const params = new URLSearchParams({ fileType: 'image' });
      if (kw.trim()) params.append('keyword', kw.trim());
      const list = await apiFetch<MediaPickerItem[]>(`/api/v1/media?${params.toString()}`);
      setLibraryItems(Array.isArray(list) ? list : []);
    } catch {
      toast.error('Không thể tải thư viện Media (kiểm tra quyền media:VIEW).');
      setLibraryItems([]);
    } finally {
      setLibraryLoading(false);
    }
  };

  const openMultiPicker = () => {
    setSelectedPaths([]);
    setKeyword('');
    setLibraryOpen(true);
    void fetchLibrary('');
  };

  const toggleSelected = (path: string) => {
    setSelectedPaths((prev) =>
      prev.includes(path) ? prev.filter((p) => p !== path) : [...prev, path]
    );
  };

  const confirmAddSelected = () => {
    if (selectedPaths.length === 0) return;
    const existing = new Set(items.map((i) => i.imageUrl));
    const added: ProjectGalleryItem[] = selectedPaths
      .filter((path) => !existing.has(path))
      .map((path) => ({
        id: createItemId('img'),
        imageUrl: path,
        caption: '',
        isActive: true,
      }));
    if (added.length > 0) {
      onChange([...items, ...added]);
      toast.success(`Đã thêm ${added.length} ảnh vào Gallery.`);
    } else {
      toast.info('Các ảnh đã chọn đều đã có trong Gallery.');
    }
    setLibraryOpen(false);
    setSelectedPaths([]);
  };

  return (
    <div className="space-y-3">
      <ClientPageSectionCard title="Cấu hình thư viện ảnh">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <Input
              label="Tiêu đề thư viện ảnh"
              value={settings.galleryTitle || ''}
              disabled={disabled}
              onChange={(e) => onPatchSettings({ galleryTitle: e.target.value })}
              placeholder="Hình ảnh giao diện thực tế"
            />
          </div>
          <Select
            label="Số cột"
            value={String(settings.galleryColumns || 3)}
            disabled={disabled}
            onChange={(e) =>
              onPatchSettings({ galleryColumns: Number(e.target.value) as 2 | 3 | 4 })
            }
            options={[
              { value: '2', label: '2 cột' },
              { value: '3', label: '3 cột' },
              { value: '4', label: '4 cột' },
            ]}
          />
        </div>
      </ClientPageSectionCard>

      <ClientPageSectionCard
        title={`Danh sách ảnh (${items.length})`}
        actions={
          !disabled ? (
            <div className="flex flex-wrap gap-2">
              <Button size="compact" style={LIST_BUTTON_STYLES.info} onClick={openMultiPicker}>
                <FolderOpen size={14} /> Chọn nhiều từ Media
              </Button>
              <Button
                size="compact"
                style={LIST_BUTTON_STYLES.primary}
                onClick={() =>
                  onChange([
                    ...items,
                    { id: createItemId('img'), imageUrl: '', caption: '', isActive: true },
                  ])
                }
              >
                <Plus size={14} /> Thêm 1 ảnh
              </Button>
            </div>
          ) : undefined
        }
      >
        {items.length === 0 ? (
          <ClientPageEmptyState message='Chưa có ảnh giao diện nào. Bấm "Chọn nhiều từ Media" để thêm nhanh nhiều ảnh cùng lúc.' />
        ) : (
          <div className="space-y-3">
            {items.map((item, idx) => (
              <div
                key={item.id}
                className="space-y-3 rounded-lg border border-border bg-background p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-text">Ảnh #{idx + 1}</span>
                  <div className="flex items-center gap-1.5">
                    <label className="mr-2 inline-flex items-center gap-1.5 text-xs text-text-muted">
                      <input
                        type="checkbox"
                        checked={item.isActive}
                        disabled={disabled}
                        onChange={(e) =>
                          onChange(
                            items.map((g, i) =>
                              i === idx ? { ...g, isActive: e.target.checked } : g
                            )
                          )
                        }
                        className="h-3.5 w-3.5 accent-primary"
                      />
                      Hiện
                    </label>
                    <ReorderButtons
                      index={idx}
                      total={items.length}
                      disabled={disabled}
                      onMove={move}
                    />
                    {!disabled && (
                      <button
                        type="button"
                        onClick={() => onChange(items.filter((_, i) => i !== idx))}
                        className="rounded-md border border-border bg-surface p-1.5 text-error hover:bg-error-light"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
                <ImagePicker
                  label="Đường dẫn ảnh"
                  value={item.imageUrl}
                  disabled={disabled}
                  aspectClass="h-36"
                  onChange={(url) =>
                    onChange(items.map((g, i) => (i === idx ? { ...g, imageUrl: url } : g)))
                  }
                />
                <Input
                  label="Chú thích (caption)"
                  value={item.caption || ''}
                  disabled={disabled}
                  onChange={(e) =>
                    onChange(
                      items.map((g, i) => (i === idx ? { ...g, caption: e.target.value } : g))
                    )
                  }
                  placeholder="Mô tả ngắn dưới ảnh..."
                />
              </div>
            ))}
          </div>
        )}
      </ClientPageSectionCard>

      {/* Multi-select Media Library Modal */}
      <Modal
        open={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        title="Chọn nhiều ảnh từ Thư viện Media"
        description={`Đã chọn ${selectedPaths.length} ảnh`}
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <Button
              size="compact"
              style={LIST_BUTTON_STYLES.secondary}
              onClick={() => setLibraryOpen(false)}
            >
              Hủy
            </Button>
            <Button
              size="compact"
              style={LIST_BUTTON_STYLES.success}
              disabled={selectedPaths.length === 0}
              onClick={confirmAddSelected}
            >
              Thêm {selectedPaths.length > 0 ? `${selectedPaths.length} ` : ''}ảnh đã chọn
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void fetchLibrary(keyword)}
              placeholder="Tìm tên ảnh..."
              className="flex-1 rounded-xl border border-border bg-surface px-3 py-2 text-sm text-text outline-none focus:border-primary"
            />
            <Button onClick={() => void fetchLibrary(keyword)}>Tìm</Button>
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
            <div className="grid max-h-[52vh] grid-cols-2 gap-3 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4">
              {libraryItems.map((media) => {
                const selected = selectedPaths.includes(media.filePath);
                return (
                  <button
                    key={media.mediaId}
                    type="button"
                    onClick={() => toggleSelected(media.filePath)}
                    className={`group relative overflow-hidden rounded-xl border text-left transition-all ${
                      selected
                        ? 'border-primary ring-2 ring-primary'
                        : 'border-border bg-surface-secondary hover:border-primary/60'
                    }`}
                  >
                    <div className="aspect-square overflow-hidden bg-surface-tertiary">
                      <img
                        src={media.filePath}
                        alt={media.fileName}
                        className="h-full w-full object-cover transition-transform group-hover:scale-105"
                      />
                    </div>
                    <span
                      className={`absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full border shadow ${
                        selected
                          ? 'border-primary bg-primary text-white'
                          : 'border-white/80 bg-black/35 text-transparent'
                      }`}
                    >
                      <Check size={14} strokeWidth={3} />
                    </span>
                    <div
                      className="truncate px-2 py-1.5 text-xs text-text-secondary"
                      title={media.fileName}
                    >
                      {media.fileName}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
