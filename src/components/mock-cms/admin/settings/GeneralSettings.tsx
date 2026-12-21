'use client';

import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  Check,
  Clock3,
  ExternalLink,
  FolderOpen,
  Globe,
  Image as ImageIcon,
  ImagePlus,
  Loader2,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  Search,
  Share2,
  X,
} from 'lucide-react';

import { useToast } from '@/components/ui';
import type { Media, MediaResponse } from '@/types/media.type';
import type { GeneralInfo } from '@/types/setting.type';
import { apiFetch } from '@/utils/api-client';
import {
  createAddressMapEmbedUrl,
  extractMapUrl,
  getMapLocationDetails,
  isShortGoogleMapsUrl,
  isGoogleMapsUrl,
  resolveMapEmbedUrl,
} from '@/utils/map-embed-url';

interface GeneralSettingsProps {
  info: GeneralInfo;

  onChange: (key: keyof GeneralInfo, value: string) => void;
}

export default function GeneralSettings({ info, onChange }: GeneralSettingsProps) {
  const toast = useToast();
  const [locationError, setLocationError] = useState('');
  const [locationNotice, setLocationNotice] = useState('');
  const [embedUrl, setEmbedUrl] = useState('');
  const [isMapUrlEditing, setIsMapUrlEditing] = useState(false);
  const [urlSearchLoading, setUrlSearchLoading] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const [mediaPickerLoading, setMediaPickerLoading] = useState(false);
  const [mediaPickerError, setMediaPickerError] = useState('');
  const [mediaPickerItems, setMediaPickerItems] = useState<Media[]>([]);
  const [mediaSearch, setMediaSearch] = useState('');
  const [selectedMedia, setSelectedMedia] = useState<Media | null>(null);
  const skipMapPreviewRef = useRef(false);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const handleLogoUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }

    const allowedTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Chỉ chấp nhận ảnh PNG, JPEG, WebP hoặc SVG.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Logo không được vượt quá 5 MB.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    setUploadingLogo(true);
    try {
      const response = await apiFetch<Media | { data?: Media }>('/api/v1/media/upload', {
        method: 'POST',
        body: formData,
      });
      const media = response ? ('filePath' in response ? response : response.data) : undefined;
      if (!media?.filePath) {
        throw new Error('Máy chủ không trả về đường dẫn ảnh hợp lệ.');
      }

      onChange('logo', media.filePath);
      toast.success('Đã tải logo lên. Nhấn “Lưu cài đặt” để áp dụng.');
    } catch (error) {
      console.error('Lỗi khi tải logo lên:', error);
      toast.error(error instanceof Error ? error.message : 'Không thể tải logo lên.');
    } finally {
      setUploadingLogo(false);
    }
  };

  const resetLogo = () => {
    onChange('logo', 'default-logo.png');
    toast.success('Đã đặt lại logo mặc định. Nhấn “Lưu cài đặt” để áp dụng.');
  };

  const logoPreviewUrl = info.logo
    ? info.logo.startsWith('http') || info.logo.startsWith('/')
      ? info.logo
      : `/images/${info.logo}`
    : '';

  const openMediaPicker = async () => {
    setMediaPickerOpen(true);
    setMediaPickerLoading(true);
    setMediaPickerError('');
    setMediaSearch('');
    setSelectedMedia(null);

    try {
      const response = await apiFetch<MediaResponse>('/api/v1/media?fileType=image');
      const items = Array.isArray(response) ? response : response.data || response.result || [];
      setMediaPickerItems(items.filter((media) => media.mimeType?.toLowerCase().startsWith('image/')));
    } catch (error) {
      console.error('Lỗi khi tải thư viện Media:', error);
      setMediaPickerItems([]);
      setMediaPickerError(
        error instanceof Error ? error.message : 'Không thể tải thư viện Media.'
      );
    } finally {
      setMediaPickerLoading(false);
    }
  };

  const closeMediaPicker = () => {
    setMediaPickerOpen(false);
    setSelectedMedia(null);
  };

  const confirmMediaSelection = () => {
    if (!selectedMedia?.filePath) {
      return;
    }

    onChange('logo', selectedMedia.filePath);
    toast.success('Đã chọn logo từ Media. Nhấn “Lưu cài đặt” để áp dụng.');
    closeMediaPicker();
  };

  const filteredMediaItems = mediaPickerItems.filter((media) =>
    media.fileName.toLowerCase().includes(mediaSearch.trim().toLowerCase())
  );

  useEffect(() => {
    if (isMapUrlEditing) {
      return;
    }
    if (skipMapPreviewRef.current) {
      skipMapPreviewRef.current = false;
      return;
    }

    const currentMapUrl = info.mapEmbedUrl?.trim() || '';
    if (!currentMapUrl) {
      setEmbedUrl('');
      return;
    }

    try {
      setEmbedUrl(resolveMapEmbedUrl(currentMapUrl));
    } catch {
      setEmbedUrl('');
    }
  }, [info.mapEmbedUrl, isMapUrlEditing]);

  const resolveAddress = () => {
    try {
      const address = info.address?.trim() || '';
      if (!address) {
        throw new Error('Vui lòng nhập địa chỉ cần tìm.');
      }

      const resolved = createAddressMapEmbedUrl(address);
      onChange('mapEmbedUrl', resolved);
      setEmbedUrl(resolved);
      setLocationError('');
      setLocationNotice('');
    } catch (error) {
      setLocationError(
        error instanceof Error ? error.message : 'Không thể tạo bản đồ từ địa chỉ đã nhập.'
      );
    }
  };

  const setResolvedMapLocation = (resolvedEmbedUrl: string, address: string | null) => {
    onChange('mapEmbedUrl', resolvedEmbedUrl);
    setEmbedUrl(resolvedEmbedUrl);
    if (address) {
      onChange('address', address);
      setLocationNotice('');
    } else {
      setLocationNotice('Đã cập nhật bản đồ; URL không chứa tên địa chỉ hoặc tọa độ để điền.');
    }
    setLocationError('');
  };

  const resolveMapUrl = async () => {
    const rawInput = info.mapEmbedUrl?.trim() || '';
    const mapUrl = extractMapUrl(rawInput);
    if (!mapUrl) {
      setLocationError('Vui lòng nhập URL Google Maps hoặc thẻ iframe.');
      return;
    }

    setUrlSearchLoading(true);
    setLocationError('');
    setLocationNotice('');

    try {
      if (isShortGoogleMapsUrl(mapUrl)) {
        const response = await fetch('/api/resolve-map-url', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: mapUrl }),
          cache: 'no-store',
        });
        const result = (await response.json()) as {
          embedUrl?: string;
          placeName?: string | null;
          lat?: string | null;
          lng?: string | null;
          message?: string;
        };
        if (!response.ok || !result.embedUrl) {
          throw new Error(result.message || 'Không thể giải mã URL Google Maps.');
        }

        const address =
          result.placeName || (result.lat && result.lng ? `${result.lat}, ${result.lng}` : null);
        setResolvedMapLocation(result.embedUrl, address);
        if (!result.placeName && result.lat && result.lng) {
          setLocationNotice('Không tìm thấy tên địa chỉ; đã điền tọa độ vào ô địa chỉ.');
        }
        return;
      }

      if (!isGoogleMapsUrl(mapUrl)) {
        throw new Error('Vui lòng nhập URL Google Maps đầy đủ hoặc thẻ iframe hợp lệ.');
      }

      const resolvedEmbedUrl = resolveMapEmbedUrl(rawInput);
      const { placeName, lat, lng } = getMapLocationDetails(mapUrl);
      const address = placeName || (lat && lng ? `${lat}, ${lng}` : null);
      setResolvedMapLocation(resolvedEmbedUrl, address);
      if (!placeName && lat && lng) {
        setLocationNotice('Không tìm thấy tên địa chỉ; đã điền tọa độ vào ô địa chỉ.');
      }
    } catch (error) {
      setLocationError(
        error instanceof Error ? error.message : 'Không thể cập nhật vị trí từ URL.'
      );
    } finally {
      setUrlSearchLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* =====================================================
          THÔNG TIN WEBSITE
      ====================================================== */}
      <SettingsSection
        icon={Globe}
        title="Thông tin website"
        description="Thông tin nhận diện và giới thiệu chung của website."
      >
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* Logo */}
          <div className="md:col-span-2">
            <p
              className="mb-1.5 block text-xs font-semibold"
              style={{ color: 'var(--text-secondary)' }}
            >
              Logo website
            </p>
            <div
              className="flex flex-col gap-4 rounded-xl border p-4 sm:flex-row sm:items-center"
              style={{
                background: 'var(--surface-secondary)',
                borderColor: 'var(--border)',
              }}
            >
              <div className="flex h-16 w-16 shrink-0 items-center justify-center">
                {logoPreviewUrl ? (
                  <img
                    src={logoPreviewUrl}
                    alt="Logo website hiện tại"
                    className="h-16 w-16 rounded-lg border bg-white object-contain p-1"
                  />
                ) : (
                  <div
                    className="flex h-16 w-16 items-center justify-center rounded-lg border bg-white"
                    style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                  >
                    <ImageIcon size={24} />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p
                  className="truncate text-xs"
                  style={{ color: 'var(--text-muted)' }}
                  title={info.logo}
                >
                  {info.logo || 'Chưa có logo'}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    disabled={uploadingLogo}
                    className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-60"
                    style={{
                      color: 'var(--primary-text)',
                      borderColor: 'var(--primary)',
                      background: 'var(--primary-light)',
                    }}
                  >
                    {uploadingLogo ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <ImagePlus size={14} />
                    )}
                    {uploadingLogo ? 'Đang tải...' : 'Chọn logo'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void openMediaPicker()}
                    disabled={uploadingLogo}
                    className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-60"
                    style={{
                      color: 'var(--primary-text)',
                      borderColor: 'var(--primary)',
                      background: 'var(--primary-light)',
                    }}
                  >
                    <FolderOpen size={14} />
                    Chọn từ Media
                  </button>
                  <button
                    type="button"
                    onClick={resetLogo}
                    disabled={uploadingLogo}
                    className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-60"
                    style={{
                      color: 'var(--text-secondary)',
                      borderColor: 'var(--border)',
                      background: 'var(--surface)',
                    }}
                  >
                    <RotateCcw size={14} />
                    Xóa / Đặt lại
                  </button>
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    onChange={handleLogoUpload}
                    className="hidden"
                    disabled={uploadingLogo}
                  />
                </div>
              </div>
            </div>
            <p className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Chọn ảnh PNG, JPEG, WebP hoặc SVG, tối đa 5 MB.
            </p>
          </div>

          {/* Company name */}
          <Field label="Tên công ty" hint="Tên doanh nghiệp hiển thị trên website.">
            <input
              value={info.companyName || ''}
              onChange={(e) => onChange('companyName', e.target.value)}
              className={inputClass}
              placeholder="CMS Technology"
            />
          </Field>

          {/* Website name */}
          <Field label="Tên website" hint="Tên thương hiệu hoặc tên website.">
            <input
              value={info.websiteName || ''}
              onChange={(e) => onChange('websiteName', e.target.value)}
              className={inputClass}
              placeholder="CMS Portal"
            />
          </Field>

          {/* Description */}
          <Field
            label="Mô tả website"
            hint="Mô tả ngắn dùng cho website."
            className="md:col-span-2"
          >
            <textarea
              rows={4}
              value={info.websiteDescription || ''}
              onChange={(e) => onChange('websiteDescription', e.target.value)}
              className={`${inputClass} resize-none`}
              placeholder="Công ty giải pháp công nghệ hàng đầu Việt Nam..."
            />
          </Field>
        </div>
      </SettingsSection>

      {/* =====================================================
          THÔNG TIN LIÊN HỆ
      ====================================================== */}
      <SettingsSection
        icon={Phone}
        title="Thông tin liên hệ"
        description="Thông tin liên hệ được sử dụng trên các trang công khai."
      >
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* Email */}
          <Field label="Email liên hệ" hint="Email chính của công ty.">
            <div className="relative">
              <Mail
                size={16}
                className="
                  pointer-events-none
                  absolute left-3 top-1/2
                  -translate-y-1/2
                "
                style={{
                  color: 'var(--text-muted)',
                }}
              />

              <input
                type="email"
                value={info.email || ''}
                onChange={(e) => onChange('email', e.target.value)}
                className={`${inputClass} pl-9`}
                placeholder="info@cms.vn"
              />
            </div>
          </Field>

          {/* Phone */}
          <Field label="Số điện thoại công ty" hint="Số điện thoại liên hệ chính.">
            <div className="relative">
              <Phone
                size={16}
                className="
                  pointer-events-none
                  absolute left-3 top-1/2
                  -translate-y-1/2
                "
                style={{
                  color: 'var(--text-muted)',
                }}
              />

              <input
                value={info.companyPhoneNumber || ''}
                onChange={(e) => onChange('companyPhoneNumber', e.target.value)}
                className={`${inputClass} pl-9`}
                placeholder="+84 28 3456 7890"
              />
            </div>
          </Field>

          {/* Address */}
          <Field
            label="Địa chỉ công ty"
            hint="Địa chỉ hiển thị trên website."
            className="md:col-span-2"
          >
            <div className="relative">
              <MapPin
                size={16}
                className="
                  pointer-events-none
                  absolute left-3 top-3
                "
                style={{
                  color: 'var(--text-muted)',
                }}
              />

              <textarea
                rows={2}
                value={info.address || ''}
                onChange={(e) => onChange('address', e.target.value)}
                className={`${inputClass} resize-none pl-9`}
                placeholder="Tầng 12, 141 Lê Duẩn, Quận 1, TP. Hồ Chí Minh"
              />
            </div>
          </Field>

          {/* Working hours */}
          <Field label="Giờ làm việc" hint="Có thể nhập nhiều dòng." className="md:col-span-2">
            <div className="relative">
              <Clock3
                size={16}
                className="
                  pointer-events-none
                  absolute left-3 top-3
                "
                style={{
                  color: 'var(--text-muted)',
                }}
              />

              <textarea
                rows={2}
                value={info.workingHours || ''}
                onChange={(e) => onChange('workingHours', e.target.value)}
                className={`${inputClass} resize-none pl-9`}
                placeholder={`Thứ 2 - Thứ 6: 08:00 - 17:30
Thứ 7: 08:00 - 12:00`}
              />
            </div>
          </Field>
        </div>
      </SettingsSection>

      {/* =====================================================
          VỊ TRÍ CÔNG TY
      ====================================================== */}
      <SettingsSection
        icon={MapPin}
        title="Vị trí công ty"
        description="Cập nhật địa chỉ công ty và vị trí hiển thị trên Google Maps."
      >
        <div className="space-y-5">
          {/* Address preview */}
          <Field label="Địa chỉ vị trí" hint="Nhập địa chỉ cụ thể hoặc URL Google Maps đầy đủ.">
            <form
              className="flex flex-col gap-3 sm:flex-row"
              onSubmit={(event) => {
                event.preventDefault();
                resolveAddress();
              }}
            >
              <input
                value={info.address || ''}
                onChange={(event) => {
                  onChange('address', event.target.value);
                  setLocationError('');
                  setLocationNotice('');
                }}
                className={`${inputClass} flex-1`}
                placeholder="Chưa có địa chỉ"
              />

              <button
                type="submit"
                className="
                  inline-flex shrink-0
                  items-center justify-center
                  gap-2 rounded-xl
                  border px-4 py-2.5
                  text-sm font-medium
                "
                style={{
                  color: 'var(--text-secondary)',
                  borderColor: 'var(--border)',
                  background: 'var(--surface-secondary)',
                }}
              >
                <MapPin size={16} />
                Tìm theo tên địa chỉ
              </button>
            </form>
          </Field>

          <div
            className="
              relative h-72
              overflow-hidden rounded-2xl
              border
            "
            style={{
              background: 'var(--surface-tertiary)',
              borderColor: 'var(--border)',
            }}
          >
            {embedUrl && (
              <iframe
                key={embedUrl}
                src={embedUrl}
                title="Bản đồ vị trí công ty"
                className="h-full w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            )}
          </div>

          {locationError && (
            <p className="text-sm text-red-600" role="alert">
              {locationError}
            </p>
          )}
          {locationNotice && (
            <p className="text-sm" style={{ color: 'var(--text-muted)' }} role="status">
              {locationNotice}
            </p>
          )}

          {/* Existing map embed URL */}
          <Field label="Google Maps Embed URL" hint="Giữ nguyên field hiện tại trong database.">
            <form
              className="flex flex-col gap-3 sm:flex-row"
              onSubmit={(event) => {
                event.preventDefault();
                void resolveMapUrl();
              }}
            >
              <div className="relative flex-1">
                <ExternalLink
                  size={16}
                  className="
                    pointer-events-none
                    absolute left-3 top-1/2
                    -translate-y-1/2
                  "
                  style={{
                    color: 'var(--text-muted)',
                  }}
                />

                <input
                  type="text"
                  value={info.mapEmbedUrl || ''}
                  onFocus={() => setIsMapUrlEditing(true)}
                  onChange={(event) => {
                    onChange('mapEmbedUrl', event.target.value);
                    setLocationError('');
                    setLocationNotice('');
                  }}
                  onBlur={() => {
                    skipMapPreviewRef.current = true;
                    setIsMapUrlEditing(false);
                  }}
                  className={`${inputClass} pl-9`}
                  placeholder="https://www.google.com/maps/embed?pb=..."
                />
              </div>

              <button
                type="submit"
                disabled={urlSearchLoading}
                className="
                  inline-flex shrink-0
                  items-center justify-center
                  gap-2 rounded-xl
                  border px-4 py-2.5
                  text-sm font-medium
                  disabled:cursor-not-allowed
                  disabled:opacity-60
                "
                style={{
                  color: 'var(--text-secondary)',
                  borderColor: 'var(--border)',
                  background: 'var(--surface-secondary)',
                }}
              >
                {urlSearchLoading ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <MapPin size={16} />
                )}
                {urlSearchLoading ? 'Đang tìm...' : 'Tìm bằng URL'}
              </button>
            </form>
          </Field>
        </div>
      </SettingsSection>

      {/* =====================================================
          MẠNG XÃ HỘI
      ====================================================== */}
      <SettingsSection
        icon={Share2}
        title="Mạng xã hội"
        description="Các liên kết mạng xã hội được sử dụng trên Navbar và Footer."
      >
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <SocialField
            label="Facebook"
            value={info.facebookLink}
            placeholder="https://facebook.com/..."
            onChange={(value) => onChange('facebookLink', value)}
          />

          <SocialField
            label="Twitter / X"
            value={info.twitterLink}
            placeholder="https://twitter.com/..."
            onChange={(value) => onChange('twitterLink', value)}
          />

          <SocialField
            label="Instagram"
            value={info.instagramLink}
            placeholder="https://instagram.com/..."
            onChange={(value) => onChange('instagramLink', value)}
          />

          <SocialField
            label="LinkedIn"
            value={info.linkedinLink}
            placeholder="https://linkedin.com/..."
            onChange={(value) => onChange('linkedinLink', value)}
          />

          <SocialField
            label="YouTube"
            value={info.youtubeLink}
            placeholder="https://youtube.com/..."
            onChange={(value) => onChange('youtubeLink', value)}
          />

          <SocialField
            label="Zalo"
            value={info.zaloLink}
            placeholder="https://zalo.me/..."
            onChange={(value) => onChange('zaloLink', value)}
          />
        </div>
      </SettingsSection>

      {/* =====================================================
          FOOTER
      ====================================================== */}
      <SettingsSection
        icon={ExternalLink}
        title="Liên kết Footer"
        description="Các liên kết phụ hiển thị ở khu vực cuối trang."
      >
        <div className="space-y-4">
          <Field label="Footer Name" hint="Nhập các tên liên kết, ngăn cách bằng dấu phẩy.">
            <textarea
              rows={3}
              value={info.footerName || ''}
              onChange={(e) => onChange('footerName', e.target.value)}
              className={`${inputClass} resize-none`}
              placeholder="Chính sách bảo mật, Điều khoản sử dụng"
            />
          </Field>

          <Field
            label="Footer Link"
            hint="Nhập các URL theo đúng thứ tự với Footer Name, ngăn cách bằng dấu phẩy."
          >
            <textarea
              rows={3}
              value={info.footerLinks || ''}
              onChange={(e) => onChange('footerLinks', e.target.value)}
              className={`${inputClass} resize-none`}
              placeholder="/chinh-sach-bao-mat, /dieu-khoan-su-dung"
            />
          </Field>
        </div>
      </SettingsSection>

      {mediaPickerOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={closeMediaPicker}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logo-media-picker-title"
            className="flex max-h-[85vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl shadow-2xl"
            style={{ background: 'var(--surface)' }}
            onClick={(event) => event.stopPropagation()}
          >
            <div
              className="flex items-center justify-between border-b px-5 py-4"
              style={{ borderColor: 'var(--border)' }}
            >
              <div className="flex items-center gap-2">
                <FolderOpen size={19} style={{ color: 'var(--primary)' }} />
                <h2
                  id="logo-media-picker-title"
                  className="text-base font-semibold"
                  style={{ color: 'var(--text)' }}
                >
                  Chọn logo từ Media
                </h2>
              </div>
              <button
                type="button"
                onClick={closeMediaPicker}
                aria-label="Đóng Media Picker"
                className="rounded-lg p-2"
                style={{ color: 'var(--text-muted)' }}
              >
                <X size={18} />
              </button>
            </div>

            <div className="border-b p-4" style={{ borderColor: 'var(--border)' }}>
              <div className="relative max-w-md">
                <Search
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--text-muted)' }}
                />
                <input
                  value={mediaSearch}
                  onChange={(event) => setMediaSearch(event.target.value)}
                  placeholder="Tìm theo tên file..."
                  className={`${inputClass} pl-9`}
                />
              </div>
            </div>

            <div
              className="min-h-48 flex-1 overflow-y-auto p-5"
              style={{ background: 'var(--surface-secondary)' }}
            >
              {mediaPickerLoading ? (
                <div
                  className="flex flex-col items-center justify-center gap-2 py-12 text-sm"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <Loader2 className="animate-spin" size={22} />
                  Đang tải thư viện Media...
                </div>
              ) : mediaPickerError ? (
                <p className="py-10 text-center text-sm text-red-600" role="alert">
                  {mediaPickerError}
                </p>
              ) : filteredMediaItems.length ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {filteredMediaItems.map((item) => {
                    const isSelected = selectedMedia?.mediaId === item.mediaId;
                    return (
                      <button
                        key={item.mediaId}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setSelectedMedia(item)}
                        className={`overflow-hidden rounded-xl border-2 text-left transition ${
                          isSelected ? 'ring-2 ring-[var(--primary)]' : ''
                        }`}
                        style={{
                          background: 'var(--surface)',
                          borderColor: isSelected ? 'var(--primary)' : 'var(--border)',
                        }}
                      >
                        <img
                          src={item.filePath}
                          alt={item.fileName}
                          className="aspect-square w-full bg-white object-contain p-2"
                        />
                        <span
                          className="block truncate px-2.5 py-2 text-xs"
                          style={{ color: 'var(--text-secondary)' }}
                          title={item.fileName}
                        >
                          {item.fileName}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p
                  className="py-10 text-center text-sm"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {mediaPickerItems.length
                    ? 'Không tìm thấy ảnh phù hợp.'
                    : 'Chưa có hình ảnh trong thư viện Media.'}
                </p>
              )}
            </div>

            <div
              className="flex justify-end gap-2 border-t px-5 py-4"
              style={{ borderColor: 'var(--border)' }}
            >
              <button
                type="button"
                onClick={closeMediaPicker}
                className="rounded-lg border px-4 py-2 text-sm font-medium"
                style={{
                  borderColor: 'var(--border)',
                  color: 'var(--text-secondary)',
                }}
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={confirmMediaSelection}
                disabled={!selectedMedia || mediaPickerLoading}
                className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
                style={{
                  background: 'var(--primary)',
                  color: 'var(--primary-foreground)',
                }}
              >
                <Check size={16} />
                Xác nhận chọn
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* =========================================================
   SECTION
========================================================= */

function SettingsSection({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: typeof Globe;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className="
        overflow-hidden
        rounded-2xl border
      "
      style={{
        background: 'var(--surface)',
        borderColor: 'var(--border)',
      }}
    >
      {/* Section header */}
      <div
        className="
          flex items-start gap-3
          border-b px-6 py-5
        "
        style={{
          borderColor: 'var(--border)',
          background: 'var(--surface-secondary)',
        }}
      >
        <div
          className="
            flex h-9 w-9
            shrink-0 items-center
            justify-center rounded-xl
          "
          style={{
            background: 'var(--primary-light)',
            color: 'var(--primary-text)',
          }}
        >
          <Icon size={18} />
        </div>

        <div>
          <h2
            className="
              font-display
              font-semibold
            "
            style={{
              color: 'var(--text)',
            }}
          >
            {title}
          </h2>

          <p
            className="mt-0.5 text-sm"
            style={{
              color: 'var(--text-secondary)',
            }}
          >
            {description}
          </p>
        </div>
      </div>

      {/* Section body */}
      <div className="p-6">{children}</div>
    </section>
  );
}

/* =========================================================
   FIELD
========================================================= */

function Field({
  label,
  hint,
  children,
  className = '',
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label
        className="
          mb-1.5 block
          text-xs font-semibold
        "
        style={{
          color: 'var(--text-secondary)',
        }}
      >
        {label}
      </label>

      {children}

      {hint && (
        <p
          className="mt-1 text-[11px]"
          style={{
            color: 'var(--text-muted)',
          }}
        >
          {hint}
        </p>
      )}
    </div>
  );
}

/* =========================================================
   SOCIAL FIELD
========================================================= */

function SocialField({
  label,
  value,
  placeholder,
  onChange,
}: {
  label: string;
  value?: string;
  placeholder: string;
  onChange: (value: string) => void;
}) {
  return (
    <Field label={label}>
      <input
        type="url"
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        className={inputClass}
        placeholder={placeholder}
      />
    </Field>
  );
}

/* =========================================================
   INPUT STYLE
========================================================= */

const inputClass = `
  w-full rounded-xl border
  px-3.5 py-2.5
  text-sm outline-none
  transition-colors
  placeholder:text-[var(--text-placeholder)]
  focus:border-[var(--primary)]
`;
