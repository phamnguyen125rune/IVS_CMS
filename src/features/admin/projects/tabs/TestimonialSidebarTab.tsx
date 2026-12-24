'use client';

import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Button, Input, Textarea } from '@/components/ui';
import ImagePicker from '@/components/shared/ImagePicker';
import type { ProjectSettings, ProjectTestimonial } from '@/types/project.type';

interface TestimonialSidebarTabProps {
  settings: ProjectSettings;
  testimonial: ProjectTestimonial | null;
  technologies: string[];
  disabled?: boolean;
  onPatchSettings: (patch: Partial<ProjectSettings>) => void;
  onChangeTestimonial: (value: ProjectTestimonial | null) => void;
  onChangeTechnologies: (items: string[]) => void;
}

export default function TestimonialSidebarTab({
  settings,
  testimonial,
  technologies,
  disabled = false,
  onPatchSettings,
  onChangeTestimonial,
  onChangeTechnologies,
}: TestimonialSidebarTabProps) {
  const [techInput, setTechInput] = useState('');

  const addTech = () => {
    const clean = techInput.trim();
    if (!clean || technologies.includes(clean)) return;
    onChangeTechnologies([...technologies, clean]);
    setTechInput('');
  };

  const t = testimonial || { quote: '', author: '', role: '', company: '', avatarUrl: '' };

  return (
    <div className="space-y-4">
      {/* Testimonial */}
      <div className="space-y-3 rounded-2xl border border-border bg-surface p-5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-text">Đánh giá khách hàng (Testimonial)</h3>
          {testimonial && !disabled && (
            <button
              type="button"
              onClick={() => onChangeTestimonial(null)}
              className="text-xs text-error hover:underline"
            >
              Xóa đánh giá
            </button>
          )}
        </div>
        <Textarea
          label="Nội dung trích dẫn"
          rows={3}
          value={t.quote}
          disabled={disabled}
          onChange={(e) => onChangeTestimonial({ ...t, quote: e.target.value })}
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Input
            label="Người đánh giá"
            value={t.author}
            disabled={disabled}
            onChange={(e) => onChangeTestimonial({ ...t, author: e.target.value })}
          />
          <Input
            label="Chức vụ"
            value={t.role}
            disabled={disabled}
            onChange={(e) => onChangeTestimonial({ ...t, role: e.target.value })}
          />
          <Input
            label="Công ty"
            value={t.company}
            disabled={disabled}
            onChange={(e) => onChangeTestimonial({ ...t, company: e.target.value })}
          />
        </div>
        <ImagePicker
          label="Ảnh đại diện (Avatar)"
          value={t.avatarUrl}
          disabled={disabled}
          aspectClass="h-24 w-24"
          onChange={(url) => onChangeTestimonial({ ...t, avatarUrl: url })}
        />
      </div>

      {/* Technologies */}
      <div className="space-y-3 rounded-2xl border border-border bg-surface p-5">
        <h3 className="text-sm font-semibold text-text">Công nghệ sử dụng (Sidebar)</h3>
        <Input
          label="Tiêu đề box công nghệ"
          value={settings.techStackTitle || ''}
          disabled={disabled}
          onChange={(e) => onPatchSettings({ techStackTitle: e.target.value })}
          placeholder="Công nghệ sử dụng"
        />
        {!disabled && (
          <div className="flex gap-2">
            <input
              type="text"
              value={techInput}
              onChange={(e) => setTechInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addTech();
                }
              }}
              placeholder="Nhập tên công nghệ (VD: Next.js) rồi bấm Enter..."
              className="flex-1 rounded-xl border border-border bg-surface px-3 py-2 text-sm text-text outline-none focus:border-primary"
            />
            <Button onClick={addTech}>
              <Plus size={14} /> Thêm
            </Button>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {technologies.map((tech) => (
            <span
              key={tech}
              className="inline-flex items-center gap-1.5 rounded-lg bg-surface-tertiary px-3 py-1.5 text-xs font-semibold text-text-secondary"
            >
              {tech}
              {!disabled && (
                <button
                  type="button"
                  onClick={() => onChangeTechnologies(technologies.filter((x) => x !== tech))}
                  className="text-text-muted hover:text-error"
                  aria-label={`Xóa ${tech}`}
                >
                  <X size={12} />
                </button>
              )}
            </span>
          ))}
        </div>
      </div>

      {/* CTA Box */}
      <div className="space-y-3 rounded-2xl border border-border bg-surface p-5">
        <h3 className="text-sm font-semibold text-text">Hộp kêu gọi hành động CTA (Sidebar)</h3>
        <Input
          label="Tiêu đề CTA"
          value={settings.ctaTitle || ''}
          disabled={disabled}
          onChange={(e) => onPatchSettings({ ctaTitle: e.target.value })}
        />
        <Textarea
          label="Mô tả ngắn"
          rows={2}
          value={settings.ctaDescription || ''}
          disabled={disabled}
          onChange={(e) => onPatchSettings({ ctaDescription: e.target.value })}
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input
            label="Nhãn nút"
            value={settings.ctaBtnText || ''}
            disabled={disabled}
            onChange={(e) => onPatchSettings({ ctaBtnText: e.target.value })}
          />
          <Input
            label="Đường dẫn nút"
            value={settings.ctaBtnUrl || ''}
            disabled={disabled}
            onChange={(e) => onPatchSettings({ ctaBtnUrl: e.target.value })}
            placeholder="/lien-he"
          />
        </div>
      </div>
    </div>
  );
}
