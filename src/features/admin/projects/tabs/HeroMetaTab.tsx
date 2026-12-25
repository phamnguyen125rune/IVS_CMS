'use client';

import { Input, Select, Textarea } from '@/components/ui';
import ImagePicker from '@/components/shared/ImagePicker';
import AboutColorPicker from '@/features/admin/about/AboutColorPicker';
import AboutIconPicker from '@/features/admin/about/AboutIconPicker';
import CategorySelectField from '@/features/admin/projects/components/CategorySelectField';
import { isSafeUrl } from '@/features/about/about.constants';
import { slugifyProject } from '@/features/projects/project.constants';
import type { ProjectDraft, ProjectHeroBgMode, ProjectMetaItem, ProjectSettings } from '@/types/project.type';

interface HeroMetaTabProps {
  draft: ProjectDraft;
  categories?: string[];
  disabled?: boolean;
  onPatchDraft: (patch: Partial<ProjectDraft>) => void;
  onPatchSettings: (patch: Partial<ProjectSettings>) => void;
  onChangeMetaItems: (items: ProjectMetaItem[]) => void;
}

export default function HeroMetaTab({
  draft,
  categories = [],
  disabled = false,
  onPatchDraft,
  onPatchSettings,
  onChangeMetaItems,
}: HeroMetaTabProps) {
  const { settings, metaItems } = draft.content;

  const updateMeta = (idx: number, patch: Partial<ProjectMetaItem>) => {
    const next = metaItems.map((item, i) => (i === idx ? { ...item, ...patch } : item));
    onChangeMetaItems(next);
  };

  return (
    <div className="space-y-4">
      <div className="space-y-4 rounded-2xl border border-border bg-surface p-5">
        <h3 className="text-sm font-semibold text-text">Thông tin chính của dự án</h3>

        <Input
          label="Tiêu đề dự án"
          value={draft.title}
          disabled={disabled}
          onChange={(e) => onPatchDraft({ title: e.target.value })}
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Input
              label="Đường dẫn (Slug)"
              value={draft.slug}
              disabled={disabled}
              onChange={(e) => onPatchDraft({ slug: e.target.value })}
              placeholder="tu-dong-tao-tu-tieu-de"
            />
            {!disabled && (
              <button
                type="button"
                onClick={() => onPatchDraft({ slug: slugifyProject(draft.title) })}
                className="text-[11px] font-medium text-primary hover:underline"
              >
                Tạo slug từ tiêu đề
              </button>
            )}
          </div>

          <Input
            label="Khách hàng"
            value={draft.clientName}
            disabled={disabled}
            onChange={(e) => onPatchDraft({ clientName: e.target.value })}
            placeholder="VD: Tên doanh nghiệp / khách hàng"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <CategorySelectField
            value={draft.category}
            options={categories}
            disabled={disabled}
            onChange={(category) => onPatchDraft({ category })}
          />
          <Input
            label="Năm thực hiện"
            value={draft.year}
            disabled={disabled}
            onChange={(e) => onPatchDraft({ year: e.target.value })}
            placeholder="2024"
          />
          {/* Tạm ẩn ô Thứ tự hiển thị — giữ trường displayOrder trong DB/BE để mở lại khi cần */}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input
            label="Thời gian triển khai"
            value={settings.duration || ''}
            disabled={disabled}
            onChange={(e) => onPatchSettings({ duration: e.target.value })}
            placeholder="6 tháng"
          />
          <Input
            label="Quy mô đội ngũ"
            value={settings.teamSize || ''}
            disabled={disabled}
            onChange={(e) => onPatchSettings({ teamSize: e.target.value })}
            placeholder="12 chuyên gia"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <Input
              label="Website dự án (nếu có)"
              value={settings.websiteUrl || ''}
              disabled={disabled}
              onChange={(e) => onPatchSettings({ websiteUrl: e.target.value })}
              placeholder="https://..."
            />
            {settings.websiteUrl?.trim() && !isSafeUrl(settings.websiteUrl) && (
              <p className="mt-1 text-xs text-error">
                Đường dẫn không hợp lệ (chỉ hỗ trợ http://, https:// hoặc /...).
              </p>
            )}
          </div>
          <Input
            label="Nhãn nút Website"
            value={settings.heroPrimaryBtnText || ''}
            disabled={disabled}
            onChange={(e) => onPatchSettings({ heroPrimaryBtnText: e.target.value })}
            placeholder="Ghé thăm Website"
          />
        </div>

        <Textarea
          label="Tóm tắt ngắn"
          rows={3}
          value={draft.summary}
          disabled={disabled}
          onChange={(e) => onPatchDraft({ summary: e.target.value })}
        />

        <ImagePicker
          label="Ảnh đại diện (Hero & Card)"
          value={draft.heroImageUrl}
          disabled={disabled}
          aspectClass="h-44"
          onChange={(url) => onPatchDraft({ heroImageUrl: url })}
        />

        <div className="flex flex-wrap gap-4 pt-1">
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-text">
            <input
              type="checkbox"
              checked={draft.isActive}
              disabled={disabled}
              onChange={(e) => onPatchDraft({ isActive: e.target.checked })}
              className="h-4 w-4 rounded accent-primary"
            />
            Hiển thị công khai trên Client
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-text">
            <input
              type="checkbox"
              checked={draft.isFeatured}
              disabled={disabled}
              onChange={(e) => onPatchDraft({ isFeatured: e.target.checked })}
              className="h-4 w-4 rounded accent-primary"
            />
            Đưa lên Dự án nổi bật (Trang chủ)
          </label>
        </div>
      </div>

      {/* Hero Background Mode (matches About HeroTab) */}
      <div className="space-y-4 rounded-2xl border border-border bg-surface p-5">
        <h3 className="text-sm font-semibold text-text">Giao diện nền Hero</h3>
        <Select
          label="Kiểu nền"
          value={settings.heroBgMode || 'theme'}
          disabled={disabled}
          onChange={(e) => onPatchSettings({ heroBgMode: e.target.value as ProjectHeroBgMode })}
          options={[
            { value: 'theme', label: 'Theo giao diện hệ thống (Theme)' },
            { value: 'custom_gradient', label: 'Gradient tùy chỉnh 2 màu' },
            { value: 'image', label: 'Dùng ảnh đại diện làm nền mờ' },
          ]}
        />

        {settings.heroBgMode === 'custom_gradient' && (
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1 text-xs font-medium text-text">
              <span>Màu bắt đầu</span>
              <input
                type="color"
                value={settings.heroBgColorStart || '#0f172a'}
                disabled={disabled}
                onChange={(e) => onPatchSettings({ heroBgColorStart: e.target.value })}
                className="h-10 w-full cursor-pointer rounded-lg border border-border bg-surface p-1"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-text">
              <span>Màu kết thúc</span>
              <input
                type="color"
                value={settings.heroBgColorEnd || '#1e3a5f'}
                disabled={disabled}
                onChange={(e) => onPatchSettings({ heroBgColorEnd: e.target.value })}
                className="h-10 w-full cursor-pointer rounded-lg border border-border bg-surface p-1"
              />
            </label>
          </div>
        )}

        {settings.heroBgMode === 'image' && (
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-text-muted">
              <span>Độ tối lớp phủ (Overlay)</span>
              <span>{settings.heroBgOverlayOpacity ?? 60}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={90}
              value={settings.heroBgOverlayOpacity ?? 60}
              disabled={disabled}
              onChange={(e) => onPatchSettings({ heroBgOverlayOpacity: Number(e.target.value) })}
              className="w-full accent-primary"
            />
          </div>
        )}
      </div>

      {/* Meta Bar Icon & Color customization */}
      <div className="space-y-4 rounded-2xl border border-border bg-surface p-5">
        <h3 className="text-sm font-semibold text-text">4 thẻ thông số nổi bật (Meta Bar)</h3>
        <div className="space-y-4">
          {metaItems.map((item, idx) => (
            <div key={`${item.key}-${idx}`} className="space-y-3 rounded-xl border border-border bg-surface-secondary p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-text">Thẻ #{idx + 1}</span>
                <label className="inline-flex items-center gap-1.5 text-xs text-text-muted">
                  <input
                    type="checkbox"
                    checked={item.isActive}
                    disabled={disabled}
                    onChange={(e) => updateMeta(idx, { isActive: e.target.checked })}
                    className="h-3.5 w-3.5 accent-primary"
                  />
                  Hiển thị
                </label>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="Nhãn"
                  value={item.label}
                  disabled={disabled}
                  onChange={(e) => updateMeta(idx, { label: e.target.value })}
                />
                <Input
                  label="Giá trị ghi đè (mặc định tự đồng bộ từ thông tin dự án)"
                  value={item.value}
                  disabled={disabled}
                  placeholder={item.key === 'custom' ? 'Nhập giá trị...' : 'Tự đồng bộ từ thông tin chính'}
                  onChange={(e) => updateMeta(idx, { value: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-text-muted">Màu nhấn</span>
                <AboutColorPicker
                  value={item.colorTheme}
                  disabled={disabled}
                  onChange={(colorTheme) => updateMeta(idx, { colorTheme })}
                />
              </div>
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-text-muted">Icon</span>
                <AboutIconPicker
                  value={item.iconKey}
                  colorTheme={item.colorTheme}
                  disabled={disabled}
                  onChange={(iconKey) => updateMeta(idx, { iconKey })}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
