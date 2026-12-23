'use client';

import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  EyeOff,
  GripVertical,
  Image as ImageIcon,
  LayoutGrid,
  Megaphone,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CustomSectionBg,
  CustomSectionLayout,
  HomeContentState,
  HomeCustomCard,
  HomeCustomSection,
  HomeIconName,
  SectionBgVariant,
} from '@/types/home-setting.type';
import {
  DEFAULT_HOME_ABOUT,
  DEFAULT_HOME_CTA,
  DEFAULT_HOME_NEWS,
  DEFAULT_HOME_PROJECTS,
  DEFAULT_HOME_SERVICES,
  DEFAULT_HOME_TESTIMONIALS,
  DEFAULT_SECTION_ORDER,
} from '@/types/home-setting.type';
import ImageSourceField from './ImageSourceField';

const ICON_OPTIONS: HomeIconName[] = [
  'Code2',
  'Palette',
  'Sparkles',
  'ShieldCheck',
  'Cloud',
  'BarChart3',
  'Users',
  'Award',
  'Building2',
  'Activity',
  'Layers',
  'Star',
];

const GRADIENT_OPTIONS: { value: string; label: string }[] = [
  { value: 'from-blue-600 to-indigo-600', label: 'Xanh dương – Indigo' },
  { value: 'from-violet-600 to-purple-600', label: 'Tím – Violet' },
  { value: 'from-cyan-600 to-teal-600', label: 'Xanh ngọc – Teal' },
  { value: 'from-emerald-600 to-green-600', label: 'Xanh lá – Emerald' },
  { value: 'from-amber-600 to-orange-600', label: 'Cam – Vàng' },
  { value: 'from-rose-600 to-pink-600', label: 'Hồng – Đỏ' },
];

const CUSTOM_BG_OPTIONS: { value: CustomSectionBg; label: string }[] = [
  { value: 'surface', label: 'Nền trắng (Surface)' },
  { value: 'light', label: 'Nền xám nhẹ (Secondary)' },
  { value: 'dark', label: 'Nền tối (Dark)' },
  { value: 'gradient', label: 'Nền xanh gradient' },
];

const BUILTIN_BG_OPTIONS: { value: SectionBgVariant; label: string }[] = [
  { value: 'default', label: 'Mặc định theo giao diện' },
  { value: 'surface', label: 'Nền trắng (Surface)' },
  { value: 'light', label: 'Nền xám nhẹ (Secondary)' },
  { value: 'dark', label: 'Nền tối (Dark)' },
  { value: 'gradient', label: 'Nền xanh gradient' },
];

const LAYOUT_OPTIONS: { value: CustomSectionLayout; label: string }[] = [
  { value: 'split-right', label: 'Chữ trái – Ảnh phải' },
  { value: 'split-left', label: 'Ảnh trái – Chữ phải' },
  { value: 'center', label: 'Căn giữa (Banner / Thông điệp)' },
  { value: 'cards', label: 'Lưới thẻ nội dung tự do' },
];

const DEFAULT_BUILTIN_LABELS: Record<string, string> = {
  about: 'Về chúng tôi & Thẻ số liệu',
  services: 'Dịch vụ giải pháp',
  projects: 'Dự án nổi bật',
  testimonials: 'Đánh giá từ khách hàng',
  news: 'Tin tức & Bài viết (Tiêu đề)',
  cta: 'Khung kêu gọi liên hệ (Bottom CTA)',
};

const inputClass =
  'w-full min-w-0 rounded-xl border px-3 py-2 text-xs outline-none transition-colors bg-[var(--surface)] text-[var(--text)] border-[var(--border)] placeholder:text-[var(--text-placeholder)] focus:border-[var(--primary)]';

interface HomeContentEditorProps {
  value: HomeContentState;
  saving: boolean;
  onChange: (next: HomeContentState) => void;
  onSave: () => Promise<void>;
}

export default function HomeContentEditor({
  value,
  saving,
  onChange,
  onSave,
}: HomeContentEditorProps) {
  const [expandedKey, setExpandedKey] = useState<string | null>('about');
  const [editingLabelKey, setEditingLabelKey] = useState<string | null>(null);
  const [labelDraft, setLabelDraft] = useState('');
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [dragOverKey, setDragOverKey] = useState<string | null>(null);

  const getSectionLabel = (key: string): string => {
    if (key.startsWith('custom:')) {
      const id = key.slice(7);
      const blk = value.customSections.find((s) => s.id === id);
      return blk?.adminLabel?.trim() || blk?.title?.trim() || 'Khối tùy chỉnh';
    }
    if (key === 'about') return value.about.adminLabel?.trim() || DEFAULT_BUILTIN_LABELS.about;
    if (key === 'services')
      return value.services.adminLabel?.trim() || DEFAULT_BUILTIN_LABELS.services;
    if (key === 'projects')
      return value.projects.adminLabel?.trim() || DEFAULT_BUILTIN_LABELS.projects;
    if (key === 'testimonials')
      return value.testimonials.adminLabel?.trim() || DEFAULT_BUILTIN_LABELS.testimonials;
    if (key === 'news') return value.news.adminLabel?.trim() || DEFAULT_BUILTIN_LABELS.news;
    if (key === 'cta') return value.cta.adminLabel?.trim() || DEFAULT_BUILTIN_LABELS.cta;
    return key;
  };

  const saveSectionLabel = (key: string) => {
    const trimmed = labelDraft.trim();
    setEditingLabelKey(null);
    if (key.startsWith('custom:')) {
      const id = key.slice(7);
      updateCustomSection(id, { adminLabel: trimmed });
      return;
    }
    if (key === 'about') onChange({ ...value, about: { ...value.about, adminLabel: trimmed } });
    if (key === 'services')
      onChange({ ...value, services: { ...value.services, adminLabel: trimmed } });
    if (key === 'projects')
      onChange({ ...value, projects: { ...value.projects, adminLabel: trimmed } });
    if (key === 'testimonials')
      onChange({ ...value, testimonials: { ...value.testimonials, adminLabel: trimmed } });
    if (key === 'news') onChange({ ...value, news: { ...value.news, adminLabel: trimmed } });
    if (key === 'cta') onChange({ ...value, cta: { ...value.cta, adminLabel: trimmed } });
  };

  const moveSection = (key: string, direction: -1 | 1) => {
    const idx = value.sectionOrder.indexOf(key);
    const target = idx + direction;
    if (idx < 0 || target < 0 || target >= value.sectionOrder.length) return;
    const nextOrder = [...value.sectionOrder];
    [nextOrder[idx], nextOrder[target]] = [nextOrder[target], nextOrder[idx]];
    onChange({ ...value, sectionOrder: nextOrder });
  };

  const reorderByDrag = (sourceKey: string, targetKey: string) => {
    if (!sourceKey || !targetKey || sourceKey === targetKey) return;
    const fromIdx = value.sectionOrder.indexOf(sourceKey);
    const toIdx = value.sectionOrder.indexOf(targetKey);
    if (fromIdx < 0 || toIdx < 0) return;
    const nextOrder = [...value.sectionOrder];
    const [moved] = nextOrder.splice(fromIdx, 1);
    nextOrder.splice(toIdx, 0, moved);
    onChange({ ...value, sectionOrder: nextOrder });
  };

  const getVisibility = (key: string): boolean => {
    if (key.startsWith('custom:')) {
      const id = key.slice(7);
      return value.customSections.find((s) => s.id === id)?.isVisible ?? true;
    }
    if (key === 'about') return value.about.isVisible;
    if (key === 'services') return value.services.isVisible;
    if (key === 'projects') return value.projects.isVisible;
    if (key === 'testimonials') return value.testimonials.isVisible;
    if (key === 'news') return value.news.isVisible;
    if (key === 'cta') return value.cta.isVisible;
    return true;
  };

  const toggleVisibility = (key: string) => {
    if (key.startsWith('custom:')) {
      const id = key.slice(7);
      onChange({
        ...value,
        customSections: value.customSections.map((s) =>
          s.id === id ? { ...s, isVisible: !s.isVisible } : s
        ),
      });
      return;
    }
    if (key === 'about')
      onChange({ ...value, about: { ...value.about, isVisible: !value.about.isVisible } });
    if (key === 'services')
      onChange({ ...value, services: { ...value.services, isVisible: !value.services.isVisible } });
    if (key === 'projects')
      onChange({ ...value, projects: { ...value.projects, isVisible: !value.projects.isVisible } });
    if (key === 'testimonials')
      onChange({
        ...value,
        testimonials: { ...value.testimonials, isVisible: !value.testimonials.isVisible },
      });
    if (key === 'news')
      onChange({ ...value, news: { ...value.news, isVisible: !value.news.isVisible } });
    if (key === 'cta')
      onChange({ ...value, cta: { ...value.cta, isVisible: !value.cta.isVisible } });
  };

  const getNextBlockId = (): string => {
    const used = new Set(value.customSections.map((s) => s.id));
    let n = value.customSections.length + 1;
    while (used.has(`blk_${n}`)) n += 1;
    return `blk_${n}`;
  };

  const addCustomSection = (preset: 'split' | 'cards' | 'banner' = 'split') => {
    const id = getNextBlockId();
    const base: HomeCustomSection =
      preset === 'cards'
        ? {
            id,
            isVisible: true,
            adminLabel: 'Khối lưới thẻ mới',
            layout: 'cards',
            eyebrow: 'Điểm nổi bật',
            title: 'Vì sao khách hàng chọn chúng tôi',
            description: 'Tùy chỉnh các thẻ nổi bật, quy trình hoặc ưu thế của doanh nghiệp.',
            imageUrl: '',
            buttonText: '',
            buttonUrl: '/lien-he',
            secondaryButtonText: '',
            secondaryButtonUrl: '',
            cards: [
              {
                title: 'Triển khai nhanh chóng',
                desc: 'Đội ngũ giàu kinh nghiệm bám sát tiến độ cam kết.',
                icon: 'Sparkles',
                url: '/dich-vu',
              },
              {
                title: 'Bảo mật tiêu chuẩn cao',
                desc: 'Kiểm thử định kỳ và mã hóa dữ liệu toàn diện.',
                icon: 'ShieldCheck',
                url: '/dich-vu',
              },
              {
                title: 'Hỗ trợ 24/7',
                desc: 'Đồng hành xuyên suốt quá trình vận hành hệ thống.',
                icon: 'Users',
                url: '/lien-he',
              },
            ],
            bgVariant: 'light',
          }
        : preset === 'banner'
          ? {
              id,
              isVisible: true,
              adminLabel: 'Khối Banner CTA mới',
              layout: 'center',
              eyebrow: 'Ưu đãi / Thông báo',
              title: 'Sẵn sàng bứt phá cùng giải pháp mới?',
              description: 'Liên hệ đội ngũ tư vấn để nhận lộ trình triển khai miễn phí.',
              imageUrl: '',
              buttonText: 'Đăng ký ngay',
              buttonUrl: '/lien-he',
              secondaryButtonText: 'Xem thêm',
              secondaryButtonUrl: '/gioi-thieu',
              cards: [],
              bgVariant: 'gradient',
            }
          : {
              id,
              isVisible: true,
              adminLabel: 'Khối Nội dung + Ảnh mới',
              layout: 'split-right',
              eyebrow: 'Khối nổi bật',
              title: 'Tiêu đề khối nội dung mới',
              description:
                'Nhập nội dung giới thiệu hoặc thông điệp bạn muốn hiển thị trên Trang chủ.',
              imageUrl: '',
              buttonText: 'Tìm hiểu thêm',
              buttonUrl: '/lien-he',
              secondaryButtonText: '',
              secondaryButtonUrl: '',
              cards: [],
              bgVariant: 'surface',
            };

    const key = `custom:${id}`;
    onChange({
      ...value,
      customSections: [...value.customSections, base],
      sectionOrder: [...value.sectionOrder, key],
    });
    setExpandedKey(key);
  };

  const duplicateCustomSection = (id: string) => {
    const src = value.customSections.find((s) => s.id === id);
    if (!src) return;
    const newId = getNextBlockId();
    const copy: HomeCustomSection = {
      ...src,
      id: newId,
      adminLabel: `${src.adminLabel?.trim() || src.title} (Bản sao)`,
      cards: src.cards ? src.cards.map((c) => ({ ...c })) : [],
    };
    const oldKey = `custom:${id}`;
    const newKey = `custom:${newId}`;
    const idx = value.sectionOrder.indexOf(oldKey);
    const nextOrder = [...value.sectionOrder];
    if (idx >= 0) nextOrder.splice(idx + 1, 0, newKey);
    else nextOrder.push(newKey);
    onChange({
      ...value,
      customSections: [...value.customSections, copy],
      sectionOrder: nextOrder,
    });
    setExpandedKey(newKey);
  };

  const removeCustomSection = (id: string) => {
    const key = `custom:${id}`;
    onChange({
      ...value,
      customSections: value.customSections.filter((s) => s.id !== id),
      sectionOrder: value.sectionOrder.filter((k) => k !== key),
    });
    if (expandedKey === key) setExpandedKey(null);
  };

  const updateCustomSection = (id: string, patch: Partial<HomeCustomSection>) => {
    onChange({
      ...value,
      customSections: value.customSections.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    });
  };

  const resetDefaults = () => {
    onChange({
      ...value,
      about: DEFAULT_HOME_ABOUT,
      services: DEFAULT_HOME_SERVICES,
      projects: DEFAULT_HOME_PROJECTS,
      testimonials: DEFAULT_HOME_TESTIMONIALS,
      news: DEFAULT_HOME_NEWS,
      cta: DEFAULT_HOME_CTA,
      customSections: [],
      sectionOrder: DEFAULT_SECTION_ORDER,
    });
  };

  const renderSectionBody = (key: string) => {
    if (key === 'about') {
      const a = value.about;
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Field label="Nhãn nhỏ (Eyebrow)">
              <input
                spellCheck={false}
                value={a.eyebrow}
                onChange={(e) => onChange({ ...value, about: { ...a, eyebrow: e.target.value } })}
                className={inputClass}
              />
            </Field>
            <Field label="Tiêu đề chính">
              <input
                spellCheck={false}
                value={a.title}
                onChange={(e) => onChange({ ...value, about: { ...a, title: e.target.value } })}
                className={inputClass}
              />
            </Field>
            <Field label="Kiểu nền">
              <select
                value={a.bgVariant || 'default'}
                onChange={(e) =>
                  onChange({
                    ...value,
                    about: { ...a, bgVariant: e.target.value as SectionBgVariant },
                  })
                }
                className={inputClass}
              >
                {BUILTIN_BG_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Đoạn mô tả 1">
            <textarea
              spellCheck={false}
              rows={2}
              value={a.description}
              onChange={(e) => onChange({ ...value, about: { ...a, description: e.target.value } })}
              className={inputClass}
            />
          </Field>
          <Field label="Đoạn mô tả 2">
            <textarea
              spellCheck={false}
              rows={2}
              value={a.subDescription}
              onChange={(e) =>
                onChange({ ...value, about: { ...a, subDescription: e.target.value } })
              }
              className={inputClass}
            />
          </Field>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Field label="Chữ liên kết">
              <input
                spellCheck={false}
                value={a.linkText}
                onChange={(e) => onChange({ ...value, about: { ...a, linkText: e.target.value } })}
                className={inputClass}
              />
            </Field>
            <Field label="Đường dẫn (URL)">
              <input
                spellCheck={false}
                value={a.linkUrl}
                onChange={(e) => onChange({ ...value, about: { ...a, linkUrl: e.target.value } })}
                className={inputClass}
              />
            </Field>
          </div>

          <div className="pt-2 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold" style={{ color: 'var(--text)' }}>
                Thẻ số liệu nổi bật ({a.stats.length})
              </span>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...value,
                    about: {
                      ...a,
                      stats: [
                        ...a.stats,
                        {
                          num: '100+',
                          label: 'Chỉ số mới',
                          icon: 'Award',
                          accentColor: 'text-blue-500',
                          bgColor: 'bg-blue-500/10',
                        },
                      ],
                    },
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg"
                style={{ background: 'var(--primary-light)', color: 'var(--primary-text)' }}
              >
                <Plus size={12} /> Thêm thẻ
              </button>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {a.stats.map((st, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl border grid grid-cols-12 gap-2 items-center relative pr-9"
                  style={{ background: 'var(--surface-secondary)', borderColor: 'var(--border)' }}
                >
                  <input
                    spellCheck={false}
                    value={st.num}
                    onChange={(e) => {
                      const stats = [...a.stats];
                      stats[idx] = { ...st, num: e.target.value };
                      onChange({ ...value, about: { ...a, stats } });
                    }}
                    placeholder="150+"
                    className={`${inputClass} col-span-3 font-bold`}
                  />
                  <input
                    spellCheck={false}
                    value={st.label}
                    onChange={(e) => {
                      const stats = [...a.stats];
                      stats[idx] = { ...st, label: e.target.value };
                      onChange({ ...value, about: { ...a, stats } });
                    }}
                    placeholder="Nhãn"
                    className={`${inputClass} col-span-5`}
                  />
                  <select
                    value={st.icon}
                    onChange={(e) => {
                      const stats = [...a.stats];
                      stats[idx] = { ...st, icon: e.target.value as HomeIconName };
                      onChange({ ...value, about: { ...a, stats } });
                    }}
                    className={`${inputClass} col-span-4`}
                  >
                    {ICON_OPTIONS.map((ico) => (
                      <option key={ico} value={ico}>
                        {ico}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...value,
                        about: { ...a, stats: a.stats.filter((_, i) => i !== idx) },
                      })
                    }
                    className="absolute top-1/2 -translate-y-1/2 right-2 p-1 rounded hover:opacity-80"
                    style={{ color: 'var(--error)' }}
                    title="Xóa thẻ"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (key === 'services') {
      const sv = value.services;
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Field label="Nhãn nhỏ (Eyebrow)">
              <input
                spellCheck={false}
                value={sv.eyebrow}
                onChange={(e) =>
                  onChange({ ...value, services: { ...sv, eyebrow: e.target.value } })
                }
                className={inputClass}
              />
            </Field>
            <Field label="Tiêu đề chính">
              <input
                spellCheck={false}
                value={sv.title}
                onChange={(e) => onChange({ ...value, services: { ...sv, title: e.target.value } })}
                className={inputClass}
              />
            </Field>
            <Field label="Kiểu nền">
              <select
                value={sv.bgVariant || 'default'}
                onChange={(e) =>
                  onChange({
                    ...value,
                    services: { ...sv, bgVariant: e.target.value as SectionBgVariant },
                  })
                }
                className={inputClass}
              >
                {BUILTIN_BG_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Mô tả section">
            <textarea
              spellCheck={false}
              rows={2}
              value={sv.description}
              onChange={(e) =>
                onChange({ ...value, services: { ...sv, description: e.target.value } })
              }
              className={inputClass}
            />
          </Field>

          <div className="flex items-center justify-between pt-1">
            <span className="text-xs font-bold" style={{ color: 'var(--text)' }}>
              Danh sách dịch vụ ({sv.items.length})
            </span>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...value,
                  services: {
                    ...sv,
                    items: [
                      ...sv.items,
                      {
                        title: 'Dịch vụ mới',
                        desc: 'Mô tả ngắn về dịch vụ...',
                        icon: 'Sparkles',
                        gradient: 'from-blue-600 to-indigo-600',
                        linkUrl: '/dich-vu',
                      },
                    ],
                  },
                })
              }
              className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg"
              style={{ background: 'var(--primary-light)', color: 'var(--primary-text)' }}
            >
              <Plus size={12} /> Thêm dịch vụ
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {sv.items.map((item, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl border space-y-2 relative"
                style={{ background: 'var(--surface-secondary)', borderColor: 'var(--border)' }}
              >
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...value,
                      services: { ...sv, items: sv.items.filter((_, i) => i !== idx) },
                    })
                  }
                  className="absolute top-2.5 right-2.5 p-1 rounded hover:opacity-80"
                  style={{ background: 'var(--error-light)', color: 'var(--error)' }}
                >
                  <Trash2 size={12} />
                </button>
                <div className="grid grid-cols-2 gap-2 pr-7">
                  <input
                    spellCheck={false}
                    value={item.title}
                    onChange={(e) => {
                      const items = [...sv.items];
                      items[idx] = { ...item, title: e.target.value };
                      onChange({ ...value, services: { ...sv, items } });
                    }}
                    placeholder="Tên dịch vụ"
                    className={inputClass}
                  />
                  <select
                    value={item.icon}
                    onChange={(e) => {
                      const items = [...sv.items];
                      items[idx] = { ...item, icon: e.target.value as HomeIconName };
                      onChange({ ...value, services: { ...sv, items } });
                    }}
                    className={inputClass}
                  >
                    {ICON_OPTIONS.map((ico) => (
                      <option key={ico} value={ico}>
                        {ico}
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  spellCheck={false}
                  rows={2}
                  value={item.desc}
                  onChange={(e) => {
                    const items = [...sv.items];
                    items[idx] = { ...item, desc: e.target.value };
                    onChange({ ...value, services: { ...sv, items } });
                  }}
                  placeholder="Mô tả"
                  className={inputClass}
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={item.gradient || 'from-blue-600 to-indigo-600'}
                    onChange={(e) => {
                      const items = [...sv.items];
                      items[idx] = { ...item, gradient: e.target.value };
                      onChange({ ...value, services: { ...sv, items } });
                    }}
                    className={inputClass}
                  >
                    {GRADIENT_OPTIONS.map((g) => (
                      <option key={g.value} value={g.value}>
                        {g.label}
                      </option>
                    ))}
                  </select>
                  <input
                    spellCheck={false}
                    value={item.linkUrl}
                    onChange={(e) => {
                      const items = [...sv.items];
                      items[idx] = { ...item, linkUrl: e.target.value };
                      onChange({ ...value, services: { ...sv, items } });
                    }}
                    placeholder="Link (/dich-vu)"
                    className={inputClass}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (key === 'projects') {
      const pr = value.projects;
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Field label="Nhãn nhỏ (Eyebrow)">
              <input
                spellCheck={false}
                value={pr.eyebrow}
                onChange={(e) =>
                  onChange({ ...value, projects: { ...pr, eyebrow: e.target.value } })
                }
                className={inputClass}
              />
            </Field>
            <Field label="Tiêu đề chính">
              <input
                spellCheck={false}
                value={pr.title}
                onChange={(e) => onChange({ ...value, projects: { ...pr, title: e.target.value } })}
                className={inputClass}
              />
            </Field>
            <Field label="Kiểu nền">
              <select
                value={pr.bgVariant || 'default'}
                onChange={(e) =>
                  onChange({
                    ...value,
                    projects: { ...pr, bgVariant: e.target.value as SectionBgVariant },
                  })
                }
                className={inputClass}
              >
                {BUILTIN_BG_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Field label="Chữ nút xem tất cả">
              <input
                spellCheck={false}
                value={pr.viewAllText}
                onChange={(e) =>
                  onChange({ ...value, projects: { ...pr, viewAllText: e.target.value } })
                }
                className={inputClass}
              />
            </Field>
            <Field label="URL xem tất cả">
              <input
                spellCheck={false}
                value={pr.viewAllUrl}
                onChange={(e) =>
                  onChange({ ...value, projects: { ...pr, viewAllUrl: e.target.value } })
                }
                className={inputClass}
              />
            </Field>
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-xs font-bold" style={{ color: 'var(--text)' }}>
              Danh sách dự án ({pr.items.length})
            </span>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...value,
                  projects: {
                    ...pr,
                    items: [
                      ...pr.items,
                      {
                        title: 'Dự án mới',
                        client: 'Khách hàng',
                        image: '',
                        tag: 'Technology',
                        url: '/du-an',
                      },
                    ],
                  },
                })
              }
              className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg"
              style={{ background: 'var(--primary-light)', color: 'var(--primary-text)' }}
            >
              <Plus size={12} /> Thêm dự án
            </button>
          </div>

          <div className="space-y-3">
            {pr.items.map((item, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-xl border space-y-3 relative"
                style={{ background: 'var(--surface-secondary)', borderColor: 'var(--border)' }}
              >
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...value,
                      projects: { ...pr, items: pr.items.filter((_, i) => i !== idx) },
                    })
                  }
                  className="absolute top-2.5 right-2.5 p-1 rounded hover:opacity-80"
                  style={{ background: 'var(--error-light)', color: 'var(--error)' }}
                >
                  <Trash2 size={12} />
                </button>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pr-7">
                  <input
                    spellCheck={false}
                    value={item.title}
                    onChange={(e) => {
                      const items = [...pr.items];
                      items[idx] = { ...item, title: e.target.value };
                      onChange({ ...value, projects: { ...pr, items } });
                    }}
                    placeholder="Tên dự án"
                    className={`${inputClass} sm:col-span-2`}
                  />
                  <input
                    spellCheck={false}
                    value={item.client}
                    onChange={(e) => {
                      const items = [...pr.items];
                      items[idx] = { ...item, client: e.target.value };
                      onChange({ ...value, projects: { ...pr, items } });
                    }}
                    placeholder="Khách hàng"
                    className={inputClass}
                  />
                  <input
                    spellCheck={false}
                    value={item.tag}
                    onChange={(e) => {
                      const items = [...pr.items];
                      items[idx] = { ...item, tag: e.target.value };
                      onChange({ ...value, projects: { ...pr, items } });
                    }}
                    placeholder="Nhãn (Tag)"
                    className={inputClass}
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2 items-end">
                  <div className="md:col-span-2">
                    <ImageSourceField
                      label="Ảnh dự án"
                      value={item.image}
                      compact
                      onChange={(url) => {
                        const items = [...pr.items];
                        items[idx] = { ...item, image: url };
                        onChange({ ...value, projects: { ...pr, items } });
                      }}
                    />
                  </div>
                  <Field label="Đường dẫn dự án">
                    <input
                      spellCheck={false}
                      value={item.url}
                      onChange={(e) => {
                        const items = [...pr.items];
                        items[idx] = { ...item, url: e.target.value };
                        onChange({ ...value, projects: { ...pr, items } });
                      }}
                      placeholder="/du-an"
                      className={inputClass}
                    />
                  </Field>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (key === 'testimonials') {
      const tm = value.testimonials;
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Field label="Nhãn nhỏ (Eyebrow)">
              <input
                spellCheck={false}
                value={tm.eyebrow}
                onChange={(e) =>
                  onChange({ ...value, testimonials: { ...tm, eyebrow: e.target.value } })
                }
                className={inputClass}
              />
            </Field>
            <Field label="Tiêu đề chính">
              <input
                spellCheck={false}
                value={tm.title}
                onChange={(e) =>
                  onChange({ ...value, testimonials: { ...tm, title: e.target.value } })
                }
                className={inputClass}
              />
            </Field>
            <Field label="Kiểu nền">
              <select
                value={tm.bgVariant || 'default'}
                onChange={(e) =>
                  onChange({
                    ...value,
                    testimonials: { ...tm, bgVariant: e.target.value as SectionBgVariant },
                  })
                }
                className={inputClass}
              >
                {BUILTIN_BG_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="flex items-center justify-between pt-1">
            <span className="text-xs font-bold" style={{ color: 'var(--text)' }}>
              Danh sách đánh giá ({tm.items.length})
            </span>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...value,
                  testimonials: {
                    ...tm,
                    items: [
                      ...tm.items,
                      {
                        name: 'Khách hàng mới',
                        role: 'Chức vụ, Công ty',
                        content: 'Nhận xét của khách hàng...',
                        avatar: '',
                        rating: 5,
                      },
                    ],
                  },
                })
              }
              className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg"
              style={{ background: 'var(--primary-light)', color: 'var(--primary-text)' }}
            >
              <Plus size={12} /> Thêm đánh giá
            </button>
          </div>

          <div className="space-y-3">
            {tm.items.map((item, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-xl border space-y-2.5 relative"
                style={{ background: 'var(--surface-secondary)', borderColor: 'var(--border)' }}
              >
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...value,
                      testimonials: { ...tm, items: tm.items.filter((_, i) => i !== idx) },
                    })
                  }
                  className="absolute top-2.5 right-2.5 p-1 rounded hover:opacity-80"
                  style={{ background: 'var(--error-light)', color: 'var(--error)' }}
                >
                  <Trash2 size={12} />
                </button>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pr-7">
                  <input
                    spellCheck={false}
                    value={item.name}
                    onChange={(e) => {
                      const items = [...tm.items];
                      items[idx] = { ...item, name: e.target.value };
                      onChange({ ...value, testimonials: { ...tm, items } });
                    }}
                    placeholder="Tên khách hàng"
                    className={inputClass}
                  />
                  <input
                    spellCheck={false}
                    value={item.role}
                    onChange={(e) => {
                      const items = [...tm.items];
                      items[idx] = { ...item, role: e.target.value };
                      onChange({ ...value, testimonials: { ...tm, items } });
                    }}
                    placeholder="Chức vụ / Công ty"
                    className={inputClass}
                  />
                  <select
                    value={item.rating}
                    onChange={(e) => {
                      const items = [...tm.items];
                      items[idx] = { ...item, rating: Number(e.target.value) };
                      onChange({ ...value, testimonials: { ...tm, items } });
                    }}
                    className={inputClass}
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} sao
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  spellCheck={false}
                  rows={2}
                  value={item.content}
                  onChange={(e) => {
                    const items = [...tm.items];
                    items[idx] = { ...item, content: e.target.value };
                    onChange({ ...value, testimonials: { ...tm, items } });
                  }}
                  placeholder="Nội dung đánh giá"
                  className={inputClass}
                />
                <ImageSourceField
                  label="Ảnh đại diện (Avatar)"
                  value={item.avatar}
                  compact
                  onChange={(url) => {
                    const items = [...tm.items];
                    items[idx] = { ...item, avatar: url };
                    onChange({ ...value, testimonials: { ...tm, items } });
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (key === 'news') {
      const nw = value.news;
      return (
        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Field label="Nhãn nhỏ (Eyebrow)">
              <input
                spellCheck={false}
                value={nw.eyebrow}
                onChange={(e) => onChange({ ...value, news: { ...nw, eyebrow: e.target.value } })}
                className={inputClass}
              />
            </Field>
            <Field label="Tiêu đề chính">
              <input
                spellCheck={false}
                value={nw.title}
                onChange={(e) => onChange({ ...value, news: { ...nw, title: e.target.value } })}
                className={inputClass}
              />
            </Field>
            <Field label="Kiểu nền">
              <select
                value={nw.bgVariant || 'default'}
                onChange={(e) =>
                  onChange({
                    ...value,
                    news: { ...nw, bgVariant: e.target.value as SectionBgVariant },
                  })
                }
                className={inputClass}
              >
                {BUILTIN_BG_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Field label="Chữ nút xem tất cả">
              <input
                spellCheck={false}
                value={nw.viewAllText}
                onChange={(e) =>
                  onChange({ ...value, news: { ...nw, viewAllText: e.target.value } })
                }
                className={inputClass}
              />
            </Field>
            <Field label="URL xem tất cả">
              <input
                spellCheck={false}
                value={nw.viewAllUrl}
                onChange={(e) =>
                  onChange({ ...value, news: { ...nw, viewAllUrl: e.target.value } })
                }
                className={inputClass}
              />
            </Field>
          </div>
          <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            * Danh sách 3 bài viết mới nhất vẫn tự động lấy từ bảng bài viết (`posts`) đã xuất bản.
          </p>
        </div>
      );
    }

    if (key === 'cta') {
      const cta = value.cta;
      return (
        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2">
              <Field label="Tiêu đề kêu gọi hành động">
                <input
                  spellCheck={false}
                  value={cta.title}
                  onChange={(e) => onChange({ ...value, cta: { ...cta, title: e.target.value } })}
                  className={inputClass}
                />
              </Field>
            </div>
            <Field label="Kiểu nền">
              <select
                value={cta.bgVariant || 'default'}
                onChange={(e) =>
                  onChange({
                    ...value,
                    cta: { ...cta, bgVariant: e.target.value as SectionBgVariant },
                  })
                }
                className={inputClass}
              >
                {BUILTIN_BG_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Mô tả ngắn">
            <textarea
              spellCheck={false}
              rows={2}
              value={cta.description}
              onChange={(e) => onChange({ ...value, cta: { ...cta, description: e.target.value } })}
              className={inputClass}
            />
          </Field>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Field label="Chữ trên nút">
              <input
                spellCheck={false}
                value={cta.btnText}
                onChange={(e) => onChange({ ...value, cta: { ...cta, btnText: e.target.value } })}
                className={inputClass}
              />
            </Field>
            <Field label="Đường dẫn (URL)">
              <input
                spellCheck={false}
                value={cta.btnUrl}
                onChange={(e) => onChange({ ...value, cta: { ...cta, btnUrl: e.target.value } })}
                className={inputClass}
              />
            </Field>
          </div>
        </div>
      );
    }

    if (key.startsWith('custom:')) {
      const id = key.slice(7);
      const blk = value.customSections.find((s) => s.id === id);
      if (!blk) return null;
      const cards = blk.cards || [];
      const currentLayout: CustomSectionLayout = blk.layout || 'split-right';

      return (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            <Field label="Tên khối (trong Admin)">
              <input
                spellCheck={false}
                value={blk.adminLabel || ''}
                onChange={(e) => updateCustomSection(id, { adminLabel: e.target.value })}
                placeholder={blk.title || 'Đặt tên khối...'}
                className={inputClass}
              />
            </Field>
            <Field label="Bố cục hiển thị">
              <select
                value={currentLayout}
                onChange={(e) =>
                  updateCustomSection(id, { layout: e.target.value as CustomSectionLayout })
                }
                className={inputClass}
              >
                {LAYOUT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Kiểu nền">
              <select
                value={blk.bgVariant}
                onChange={(e) =>
                  updateCustomSection(id, { bgVariant: e.target.value as CustomSectionBg })
                }
                className={inputClass}
              >
                {CUSTOM_BG_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Nhãn nhỏ (Eyebrow)">
              <input
                spellCheck={false}
                value={blk.eyebrow}
                onChange={(e) => updateCustomSection(id, { eyebrow: e.target.value })}
                className={inputClass}
              />
            </Field>
          </div>

          <Field label="Tiêu đề khối">
            <input
              spellCheck={false}
              value={blk.title}
              onChange={(e) => updateCustomSection(id, { title: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Nội dung mô tả">
            <textarea
              spellCheck={false}
              rows={3}
              value={blk.description}
              onChange={(e) => updateCustomSection(id, { description: e.target.value })}
              className={inputClass}
            />
          </Field>

          {(currentLayout === 'split-right' || currentLayout === 'split-left') && (
            <ImageSourceField
              label="Hình ảnh minh họa"
              value={blk.imageUrl}
              onChange={(url) => updateCustomSection(id, { imageUrl: url })}
            />
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            <Field label="Nút chính (Tùy chọn)">
              <input
                spellCheck={false}
                value={blk.buttonText}
                onChange={(e) => updateCustomSection(id, { buttonText: e.target.value })}
                placeholder="VD: Liên hệ ngay"
                className={inputClass}
              />
            </Field>
            <Field label="URL nút chính">
              <input
                spellCheck={false}
                value={blk.buttonUrl}
                onChange={(e) => updateCustomSection(id, { buttonUrl: e.target.value })}
                placeholder="/lien-he"
                className={inputClass}
              />
            </Field>
            <Field label="Nút phụ (Tùy chọn)">
              <input
                spellCheck={false}
                value={blk.secondaryButtonText || ''}
                onChange={(e) => updateCustomSection(id, { secondaryButtonText: e.target.value })}
                placeholder="VD: Xem thêm"
                className={inputClass}
              />
            </Field>
            <Field label="URL nút phụ">
              <input
                spellCheck={false}
                value={blk.secondaryButtonUrl || ''}
                onChange={(e) => updateCustomSection(id, { secondaryButtonUrl: e.target.value })}
                placeholder="/gioi-thieu"
                className={inputClass}
              />
            </Field>
          </div>

          {currentLayout === 'cards' && (
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold" style={{ color: 'var(--text)' }}>
                  Danh sách thẻ trong khối ({cards.length})
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateCustomSection(id, {
                      cards: [
                        ...cards,
                        {
                          title: 'Thẻ mới',
                          desc: 'Mô tả ngắn cho thẻ...',
                          icon: 'Sparkles',
                          url: '',
                        },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg"
                  style={{ background: 'var(--primary-light)', color: 'var(--primary-text)' }}
                >
                  <Plus size={12} /> Thêm thẻ
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {cards.map((card, cIdx) => {
                  const updateCard = (patch: Partial<HomeCustomCard>) => {
                    const nextCards = [...cards];
                    nextCards[cIdx] = { ...card, ...patch };
                    updateCustomSection(id, { cards: nextCards });
                  };
                  return (
                    <div
                      key={cIdx}
                      className="p-3 rounded-xl border space-y-2 relative"
                      style={{
                        background: 'var(--surface-secondary)',
                        borderColor: 'var(--border)',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          updateCustomSection(id, {
                            cards: cards.filter((_, i) => i !== cIdx),
                          })
                        }
                        className="absolute top-2.5 right-2.5 p-1 rounded hover:opacity-80"
                        style={{ background: 'var(--error-light)', color: 'var(--error)' }}
                        title="Xóa thẻ"
                      >
                        <Trash2 size={12} />
                      </button>
                      <div className="grid grid-cols-2 gap-2 pr-7">
                        <input
                          spellCheck={false}
                          value={card.title}
                          onChange={(e) => updateCard({ title: e.target.value })}
                          placeholder="Tiêu đề thẻ"
                          className={inputClass}
                        />
                        <select
                          value={card.icon}
                          onChange={(e) => updateCard({ icon: e.target.value as HomeIconName })}
                          className={inputClass}
                        >
                          {ICON_OPTIONS.map((ico) => (
                            <option key={ico} value={ico}>
                              {ico}
                            </option>
                          ))}
                        </select>
                      </div>
                      <textarea
                        spellCheck={false}
                        rows={2}
                        value={card.desc}
                        onChange={(e) => updateCard({ desc: e.target.value })}
                        placeholder="Mô tả thẻ"
                        className={inputClass}
                      />
                      <input
                        spellCheck={false}
                        value={card.url}
                        onChange={(e) => updateCard({ url: e.target.value })}
                        placeholder="Link tùy chọn (/dich-vu)"
                        className={inputClass}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      );
    }

    return null;
  };

  return (
    <div spellCheck={false} className="space-y-4">
      {/* Toolbar */}
      <div
        className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 p-4 rounded-2xl border"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="min-w-0">
          <h2 className="text-sm font-bold" style={{ color: 'var(--text)' }}>
            Bố cục & Nội dung Trang chủ
          </h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            Kéo thả tay cầm <strong>⋮⋮</strong> để đổi vị trí (số thứ tự tự cập nhật), bấm biểu
            tượng bút để đổi tên khối, chọn màu nền hoặc thêm khối tùy chỉnh.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => addCustomSection('split')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold hover:opacity-85"
            style={{
              background: 'var(--primary-light)',
              color: 'var(--primary-text)',
              borderColor: 'var(--primary-soft)',
            }}
          >
            <ImageIcon size={13} /> + Khối Ảnh
          </button>
          <button
            type="button"
            onClick={() => addCustomSection('cards')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold hover:opacity-85"
            style={{
              background: 'var(--primary-light)',
              color: 'var(--primary-text)',
              borderColor: 'var(--primary-soft)',
            }}
          >
            <LayoutGrid size={13} /> + Lưới thẻ
          </button>
          <button
            type="button"
            onClick={() => addCustomSection('banner')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold hover:opacity-85"
            style={{
              background: 'var(--primary-light)',
              color: 'var(--primary-text)',
              borderColor: 'var(--primary-soft)',
            }}
          >
            <Megaphone size={13} /> + Banner CTA
          </button>

          <button
            type="button"
            onClick={resetDefaults}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold hover:opacity-85"
            style={{
              background: 'var(--surface-secondary)',
              color: 'var(--text-secondary)',
              borderColor: 'var(--border)',
            }}
          >
            <RotateCcw size={13} /> Mặc định
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => void onSave()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold hover:opacity-90 disabled:opacity-50"
            style={{ background: 'var(--primary)', color: 'var(--primary-foreground)' }}
          >
            <Save size={14} /> {saving ? 'Đang lưu...' : 'Lưu nội dung'}
          </button>
        </div>
      </div>

      {/* Pinned #1 Hero Banner Reference */}
      <div
        className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl border border-dashed"
        style={{
          background: 'var(--surface-secondary)',
          borderColor: 'var(--border)',
          color: 'var(--text-secondary)',
        }}
      >
        <div className="flex items-center gap-2.5 text-xs">
          <span
            className="inline-flex items-center justify-center w-7 h-6 rounded-lg font-mono text-[11px] font-bold"
            style={{ background: 'var(--primary-light)', color: 'var(--primary-text)' }}
          >
            #1
          </span>
          <span className="font-semibold" style={{ color: 'var(--text)' }}>
            Hero Banner (Cố định đầu trang)
          </span>
          <span className="hidden sm:inline">— Quản lý ở tab Banner &amp; Slider</span>
        </div>
      </div>

      {/* Draggable Dynamic Sections */}
      <div className="space-y-2.5">
        {value.sectionOrder.map((key, idx) => {
          const isCustom = key.startsWith('custom:');
          const customId = isCustom ? key.slice(7) : '';
          const displayLabel = getSectionLabel(key);
          const isVisible = getVisibility(key);
          const isOpen = expandedKey === key;
          const isEditingName = editingLabelKey === key;
          const isDragging = dragKey === key;
          const isDropTarget = dragOverKey === key && dragKey !== key;

          return (
            <div
              key={key}
              draggable={!isEditingName}
              onDragStart={(e) => {
                setDragKey(key);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', key);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragKey && dragKey !== key) {
                  setDragOverKey(key);
                }
              }}
              onDragLeave={() => {
                if (dragOverKey === key) setDragOverKey(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                const source = e.dataTransfer.getData('text/plain') || dragKey || '';
                reorderByDrag(source, key);
                setDragKey(null);
                setDragOverKey(null);
              }}
              onDragEnd={() => {
                setDragKey(null);
                setDragOverKey(null);
              }}
              className={`rounded-2xl border overflow-hidden transition-all ${
                isDragging ? 'opacity-50 scale-[0.99]' : ''
              } ${isDropTarget ? 'ring-2 ring-blue-500 border-blue-500' : ''}`}
              style={{
                background: 'var(--surface)',
                borderColor: isDropTarget
                  ? 'var(--primary)'
                  : isOpen
                    ? 'var(--primary)'
                    : 'var(--border)',
              }}
            >
              <div
                className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
                style={{ background: isOpen ? 'var(--surface-secondary)' : 'var(--surface)' }}
              >
                <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                  <span
                    className="cursor-grab active:cursor-grabbing p-1 rounded-md hover:opacity-80 shrink-0"
                    style={{ color: 'var(--text-muted)' }}
                    title="Kéo thả để đổi thứ tự khối"
                  >
                    <GripVertical size={15} />
                  </span>

                  <span
                    className="inline-flex items-center justify-center w-7 h-6 rounded-lg font-mono text-[11px] font-bold shrink-0"
                    style={{
                      background: isCustom ? 'var(--success-light)' : 'var(--primary-light)',
                      color: isCustom ? 'var(--success)' : 'var(--primary-text)',
                    }}
                  >
                    #{idx + 2}
                  </span>

                  {isEditingName ? (
                    <div className="flex items-center gap-1.5 flex-1 min-w-0">
                      <input
                        autoFocus
                        spellCheck={false}
                        value={labelDraft}
                        onChange={(e) => setLabelDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') saveSectionLabel(key);
                          if (e.key === 'Escape') setEditingLabelKey(null);
                        }}
                        className="flex-1 min-w-0 rounded-lg border px-2.5 py-1 text-xs font-semibold outline-none bg-[var(--surface)] text-[var(--text)] border-[var(--primary)]"
                      />
                      <button
                        type="button"
                        onClick={() => saveSectionLabel(key)}
                        className="p-1 rounded-lg"
                        style={{ background: 'var(--success-light)', color: 'var(--success)' }}
                        title="Lưu tên"
                      >
                        <Check size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingLabelKey(null)}
                        className="p-1 rounded-lg"
                        style={{
                          background: 'var(--surface-tertiary)',
                          color: 'var(--text-secondary)',
                        }}
                        title="Hủy"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 flex-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => setExpandedKey(isOpen ? null : key)}
                        className="flex items-center gap-1.5 text-left min-w-0 flex-1"
                      >
                        {isOpen ? (
                          <ChevronUp size={15} style={{ color: 'var(--primary)' }} />
                        ) : (
                          <ChevronDown size={15} style={{ color: 'var(--text-muted)' }} />
                        )}
                        <span
                          className="text-sm font-semibold truncate"
                          style={{ color: 'var(--text)' }}
                        >
                          {displayLabel}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setLabelDraft(displayLabel);
                          setEditingLabelKey(key);
                        }}
                        className="p-1 rounded-lg opacity-70 hover:opacity-100 shrink-0"
                        style={{ color: 'var(--text-secondary)' }}
                        title="Đổi tên khối"
                      >
                        <Pencil size={13} />
                      </button>
                      {isCustom && (
                        <span
                          className="px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0"
                          style={{
                            background: 'var(--success-light)',
                            color: 'var(--success)',
                          }}
                        >
                          Tùy chỉnh
                        </span>
                      )}
                      {!isVisible && (
                        <span
                          className="px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0"
                          style={{
                            background: 'var(--surface-tertiary)',
                            color: 'var(--text-muted)',
                          }}
                        >
                          Đang ẩn
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveSection(key, -1)}
                    className="p-1.5 rounded-lg border disabled:opacity-30"
                    style={{
                      borderColor: 'var(--border)',
                      color: 'var(--text-secondary)',
                      background: 'var(--surface)',
                    }}
                    title="Đưa lên"
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    type="button"
                    disabled={idx === value.sectionOrder.length - 1}
                    onClick={() => moveSection(key, 1)}
                    className="p-1.5 rounded-lg border disabled:opacity-30"
                    style={{
                      borderColor: 'var(--border)',
                      color: 'var(--text-secondary)',
                      background: 'var(--surface)',
                    }}
                    title="Đưa xuống"
                  >
                    <ArrowDown size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleVisibility(key)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium"
                    style={
                      isVisible
                        ? {
                            background: 'var(--success-light)',
                            color: 'var(--success)',
                            borderColor: 'var(--success)',
                          }
                        : {
                            background: 'var(--surface-secondary)',
                            color: 'var(--text-muted)',
                            borderColor: 'var(--border)',
                          }
                    }
                    title={isVisible ? 'Ẩn khỏi trang chủ' : 'Hiện trên trang chủ'}
                  >
                    {isVisible ? <Eye size={13} /> : <EyeOff size={13} />}
                    {isVisible ? 'Hiện' : 'Ẩn'}
                  </button>
                  {isCustom && (
                    <>
                      <button
                        type="button"
                        onClick={() => duplicateCustomSection(customId)}
                        className="p-1.5 rounded-lg border hover:opacity-80"
                        style={{
                          background: 'var(--primary-light)',
                          color: 'var(--primary-text)',
                          borderColor: 'var(--primary-soft)',
                        }}
                        title="Nhân bản khối này"
                      >
                        <Copy size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeCustomSection(customId)}
                        className="p-1.5 rounded-lg border hover:opacity-80"
                        style={{
                          background: 'var(--error-light)',
                          color: 'var(--error)',
                          borderColor: 'var(--error-light)',
                        }}
                        title="Xóa khối này"
                      >
                        <Trash2 size={13} />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {isOpen && (
                <div className="p-4 border-t" style={{ borderColor: 'var(--border)' }}>
                  {renderSectionBody(key)}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1 min-w-0">
      <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
        {label}
      </label>
      {children}
    </div>
  );
}
