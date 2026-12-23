'use client';

/* eslint-disable @next/next/no-img-element */

import React, { useRef, useState } from 'react';
import { Upload, Image as ImageIcon, Loader2, X } from 'lucide-react';
import { useToast } from '@/components/ui';
import { homeSettingService, resolveMediaUrl } from '@/services/home-setting.service';
import BannerMediaPickerModal from './BannerMediaPickerModal';

const ACCEPTED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/svg+xml',
]);
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

interface ImageSourceFieldProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  placeholder?: string;
  required?: boolean;
  compact?: boolean;
}

export default function ImageSourceField({
  label,
  value,
  onChange,
  placeholder = 'https://... hoặc chọn từ Media',
  required = false,
  compact = false,
}: ImageSourceFieldProps) {
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [mediaOpen, setMediaOpen] = useState(false);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!ACCEPTED_IMAGE_TYPES.has(file.type)) {
      toast.warning('Chỉ hỗ trợ ảnh JPEG, PNG, GIF, WebP hoặc SVG.');
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      toast.warning('Dung lượng ảnh tối đa 5MB (bảo vệ quota Cloudinary Free).');
      return;
    }

    try {
      setUploading(true);
      const uploaded = await homeSettingService.uploadImage(file);
      if (uploaded?.mediaId || uploaded?.filePath) {
        onChange(resolveMediaUrl(uploaded));
        toast.success('Đã tải ảnh lên Media thành công.');
      } else {
        toast.error('Không nhận được đường dẫn ảnh sau khi tải lên.');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error && err.message ? err.message : 'Tải ảnh lên thất bại.';
      toast.error(msg);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <label
        className="block text-xs font-semibold"
        style={{ color: 'var(--text-secondary)' }}
      >
        {label} {required && <span style={{ color: 'var(--error)' }}>*</span>}
      </label>

      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          spellCheck={false}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          required={required}
          className="flex-1 rounded-xl border px-3 py-2 text-xs outline-none transition-colors bg-[var(--surface)] text-[var(--text)] border-[var(--border)] placeholder:text-[var(--text-placeholder)] focus:border-[var(--primary)]"
        />

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-opacity hover:opacity-85 disabled:opacity-50"
            style={{
              background: 'var(--primary-light)',
              color: 'var(--primary-text)',
              borderColor: 'var(--primary-soft)',
            }}
            title="Tải ảnh mới lên Media (Cloudinary)"
          >
            {uploading ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
            Tải lên
          </button>

          <button
            type="button"
            onClick={() => setMediaOpen(true)}
            disabled={uploading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-opacity hover:opacity-85"
            style={{
              background: 'var(--surface)',
              color: 'var(--text)',
              borderColor: 'var(--border)',
            }}
            title="Chọn ảnh có sẵn từ thư viện Media"
          >
            <ImageIcon size={13} />
            Media
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/gif,image/webp,image/svg+xml"
          className="hidden"
          onChange={(e) => void handleFileChange(e)}
        />
      </div>

      {value && !compact && (
        <div
          className="relative inline-flex items-center gap-3 p-2 rounded-xl border"
          style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <img
            src={value}
            alt={label}
            className="w-24 h-16 rounded-lg object-cover bg-slate-100"
          />
          <button
            type="button"
            onClick={() => onChange('')}
            className="p-1 rounded-lg hover:opacity-80"
            style={{ background: 'var(--error-light)', color: 'var(--error)' }}
            title="Xóa ảnh"
          >
            <X size={13} />
          </button>
        </div>
      )}

      <BannerMediaPickerModal
        isOpen={mediaOpen}
        onClose={() => setMediaOpen(false)}
        onSelect={(url) => onChange(url)}
      />
    </div>
  );
}
