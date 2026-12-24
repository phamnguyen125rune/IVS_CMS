'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Layers,
  Loader2,
  Mail,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Star,
  Trash2,
} from 'lucide-react';
import { LocalizedLink as Link } from '@/components/navigation/LocalizedLink';
import ImagePicker from '@/components/shared/ImagePicker';
import { Button, Input, Textarea, useToast } from '@/components/ui';
import {
  DEFAULT_LEGAL_DOCUMENTS,
  LEGAL_DOCUMENT_META,
} from '@/features/legal/legal.constants';
import LegalValuesTab from './LegalValuesTab';
import LegalDocumentPreviewPane from './LegalDocumentPreviewPane';
import { getLegalDocument, saveLegalDocument } from '@/services/legal-document.service';
import { permissionService } from '@/services/permission.service';
import type {
  LegalDocumentData,
  LegalDocumentKind,
  LegalDocumentSection,
} from '@/types/legal-document.type';

type LegalTabKey = 'layout' | 'hero' | 'values' | 'content' | 'footer' | 'seo';

interface LegalDocumentAdminPageProps {
  kind: LegalDocumentKind;
}

export default function LegalDocumentAdminPage({ kind }: LegalDocumentAdminPageProps) {
  const toast = useToast();
  const meta = LEGAL_DOCUMENT_META[kind];
  const Icon = kind === 'privacy' ? ShieldCheck : FileText;
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<LegalTabKey>('layout');
  const [showPreview, setShowPreview] = useState(true);
  const [savedData, setSavedData] = useState<LegalDocumentData>(DEFAULT_LEGAL_DOCUMENTS[kind]);
  const [draft, setDraft] = useState<LegalDocumentData>(DEFAULT_LEGAL_DOCUMENTS[kind]);
  const [canUpdate, setCanUpdate] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [document, allowed] = await Promise.all([
        getLegalDocument(kind),
        permissionService
          .checkPermission({
            apiLink: kind === 'privacy' ? 'privacy-policy' : 'terms-of-use',
            actionName: 'UPDATE',
          })
          .catch(() => false),
      ]);
      setCanUpdate(allowed === true);
      setSavedData(document);
      setDraft(document);
    } catch (error) {
      console.error(`Unable to load ${kind} legal document editor.`, error);
      toast.error(`Không thể tải dữ liệu ${meta.label}.`);
    } finally {
      setLoading(false);
    }
  }, [kind, meta.label, toast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const isDirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(savedData),
    [draft, savedData]
  );

  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!isDirty) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  const updateDocument = (patch: Partial<LegalDocumentData>) => {
    setDraft((current) => ({ ...current, ...patch }));
  };

  const updateSection = (sectionId: string, patch: Partial<LegalDocumentSection>) => {
    setDraft((current) => ({
      ...current,
      sections: current.sections.map((section) =>
        section.id === sectionId ? { ...section, ...patch } : section
      ),
    }));
  };

  const moveLayoutItem = (index: number, offset: -1 | 1) => {
    const items = [
      { key: 'values', displayOrder: draft.values.displayOrder },
      ...draft.sections.map((section) => ({
        key: section.id,
        displayOrder: section.displayOrder,
      })),
    ].sort((left, right) => left.displayOrder - right.displayOrder);
    const target = index + offset;
    if (target < 0 || target >= items.length) return;
    const [moved] = items.splice(index, 1);
    items.splice(target, 0, moved);
    const orderByKey = new Map(items.map((item, displayOrder) => [item.key, displayOrder]));
    updateDocument({
      values: {
        ...draft.values,
        displayOrder: orderByKey.get('values') ?? draft.values.displayOrder,
      },
      sections: draft.sections.map((section) => ({
        ...section,
        displayOrder: orderByKey.get(section.id) ?? section.displayOrder,
      })),
    });
  };

  const addSection = () => {
    const lastDisplayOrder = Math.max(
      draft.values.displayOrder,
      ...draft.sections.map((section) => section.displayOrder)
    );
    const nextSection: LegalDocumentSection = {
      id: `section-${crypto.randomUUID()}`,
      title: 'Mục mới',
      summary: '',
      content: [''],
      displayOrder: lastDisplayOrder + 1,
      isActive: true,
    };
    updateDocument({ sections: [...draft.sections, nextSection] });
    setActiveTab('content');
  };

  const deleteSection = (section: LegalDocumentSection) => {
    if (!window.confirm(`Bạn có chắc muốn xóa mục "${section.title}"?`)) return;
    const remaining = draft.sections.filter((item) => item.id !== section.id);
    const items = [
      { key: 'values', displayOrder: draft.values.displayOrder },
      ...remaining.map((item) => ({ key: item.id, displayOrder: item.displayOrder })),
    ].sort((left, right) => left.displayOrder - right.displayOrder);
    const orderByKey = new Map(items.map((item, displayOrder) => [item.key, displayOrder]));
    updateDocument({
      values: {
        ...draft.values,
        displayOrder: orderByKey.get('values') ?? draft.values.displayOrder,
      },
      sections: remaining.map((item) => ({
        ...item,
        displayOrder: orderByKey.get(item.id) ?? item.displayOrder,
      })),
    });
  };

  const handleSave = async () => {
    if (!draft.hero.title.trim()) {
      toast.warning('Tiêu đề trang không được để trống.');
      setActiveTab('hero');
      return;
    }
    if (draft.sections.some((section) => !section.title.trim())) {
      toast.warning('Tiêu đề các mục nội dung không được để trống.');
      setActiveTab('content');
      return;
    }

    try {
      setSaving(true);
      const updated = await saveLegalDocument(draft);
      setSavedData(updated);
      setDraft(updated);
      toast.success('Đã lưu.');
    } catch (error) {
      console.error(`Unable to save ${kind} legal document.`, error);
      toast.error('Không thể lưu dữ liệu lên máy chủ. Vui lòng thử lại.');
    } finally {
      setSaving(false);
    }
  };

  const layoutItems = [
    ...draft.sections.map((section) => ({
      id: section.id,
      title: section.title,
      summary: section.summary,
      displayOrder: section.displayOrder,
      isActive: section.isActive,
      isValues: false,
    })),
    {
      id: 'values',
      title: draft.values.title || 'Giá trị',
      summary: draft.values.description || 'Các thẻ giá trị/cam kết của trang.',
      displayOrder: draft.values.displayOrder,
      isActive: draft.values.isActive,
      isValues: true,
    },
  ].sort((left, right) => left.displayOrder - right.displayOrder);

  const tabs: { key: LegalTabKey; label: string; icon: typeof Layers; badge?: number }[] = [
    { key: 'layout', label: 'Bố cục', icon: Layers, badge: layoutItems.length },
    { key: 'hero', label: 'Hero / Mở đầu', icon: Eye },
    { key: 'values', label: `Giá trị (${draft.highlights.length})`, icon: Star },
    { key: 'content', label: 'Nội dung', icon: FileText, badge: draft.sections.length },
    { key: 'footer', label: 'Thông tin liên hệ', icon: Mail },
    { key: 'seo', label: 'SEO', icon: Search },
  ];

  return (
    <div className="min-h-full space-y-5 bg-background p-4 pb-24 text-text sm:p-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="flex flex-wrap items-center gap-2.5 font-display text-xl font-bold tracking-tight text-text">
            <Icon size={24} className="text-primary" />
            <span>Quản lý {meta.label}</span>
            {isDirty && (
              <span className="rounded-full bg-warning-light px-2.5 py-0.5 text-xs font-medium text-warning">
                • Chưa lưu
              </span>
            )}
          </h1>
          <p className="mt-1 text-sm text-text-secondary">{meta.description}</p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowPreview((value) => !value)}>
            {showPreview ? <PanelRightClose size={15} /> : <PanelRightOpen size={15} />}
            {showPreview ? 'Ẩn xem trước' : 'Hiện xem trước'}
          </Button>
          <Link
            to={meta.clientPath}
            target="_blank"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-transparent px-3 text-xs font-medium text-text transition-colors hover:bg-hover"
          >
            <ExternalLink size={14} />
            Xem trang thật
          </Link>
          <Button variant="outline" size="sm" disabled={loading} onClick={() => void loadData()}>
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            Làm mới
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto border-b border-border pb-1">
        {tabs.map(({ key, label, icon: TabIcon, badge }) => {
          const active = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-t-xl border-b-2 px-3.5 py-2 text-sm font-medium transition-colors ${
                active
                  ? 'border-primary bg-primary-light text-primary-text'
                  : 'border-transparent text-text-secondary hover:bg-hover hover:text-text'
              }`}
            >
              <TabIcon size={15} />
              <span>{label}</span>
              {typeof badge === 'number' && (
                <span className="rounded-full bg-surface-tertiary px-1.5 py-0.5 text-[11px] text-text-secondary">
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-surface py-20 text-sm text-text-muted">
          <Loader2 size={24} className="animate-spin text-primary" />
          Đang tải cấu hình...
        </div>
      ) : (
        <div
          className={`grid grid-cols-1 items-start gap-5 ${
            showPreview ? 'xl:grid-cols-[minmax(0,1fr)_minmax(420px,48%)]' : ''
          }`}
        >
          <div className="min-w-0">
            {activeTab === 'layout' && (
              <LayoutEditor
                items={layoutItems}
                disabled={!canUpdate}
                onMove={moveLayoutItem}
                onToggle={(item) =>
                  item.isValues
                    ? updateDocument({
                        values: { ...draft.values, isActive: !draft.values.isActive },
                      })
                    : updateSection(item.id, { isActive: !item.isActive })
                }
              />
            )}
            {activeTab === 'hero' && (
              <HeroEditor
                document={draft}
                disabled={!canUpdate}
                onHeroChange={(patch) =>
                  updateDocument({ hero: { ...draft.hero, ...patch } })
                }
                onContentChange={(patch) =>
                  updateDocument({ content: { ...draft.content, ...patch } })
                }
              />
            )}
            {activeTab === 'values' && (
              <LegalValuesTab
                settings={draft.values}
                items={draft.highlights}
                disabled={!canUpdate}
                onChangeSettings={(patch) =>
                  updateDocument({ values: { ...draft.values, ...patch } })
                }
                onChangeItems={(highlights) => updateDocument({ highlights })}
              />
            )}
            {activeTab === 'content' && (
              <ContentEditor
                sections={draft.sections}
                disabled={!canUpdate}
                onAdd={addSection}
                onUpdate={updateSection}
                onDelete={deleteSection}
              />
            )}
            {activeTab === 'footer' && (
              <FooterEditor
                document={draft}
                disabled={!canUpdate}
                onChange={(patch) => updateDocument({ footer: { ...draft.footer, ...patch } })}
              />
            )}
            {activeTab === 'seo' && (
              <SeoEditor
                document={draft}
                disabled={!canUpdate}
                onChange={(patch) => updateDocument({ seo: { ...draft.seo, ...patch } })}
              />
            )}
          </div>
          {showPreview && (
            <div className="min-w-0">
              <LegalDocumentPreviewPane document={draft} />
            </div>
          )}
        </div>
      )}

      {isDirty && canUpdate && (
        <div className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2">
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-primary bg-surface px-4 py-3 shadow-xl sm:flex-row sm:items-center">
            <div className="text-sm font-medium text-text">Có thay đổi chưa lưu</div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={saving}
                onClick={() => {
                  setDraft(savedData);
                  toast.info('Đã hủy thay đổi.');
                }}
              >
                <RotateCcw size={14} />
                Hủy
              </Button>
              <Button size="sm" loading={saving} onClick={handleSave}>
                {!saving && <Save size={14} />}
                {saving ? 'Đang lưu...' : 'Lưu'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function LayoutEditor({
  items,
  disabled,
  onMove,
  onToggle,
}: {
  items: {
    id: string;
    sectionKey?: string;
    valueKey?: string;
    title: string;
    summary: string;
    displayOrder: number;
    isActive: boolean;
    isValues: boolean;
  }[];
  disabled: boolean;
  onMove: (index: number, offset: -1 | 1) => void;
  onToggle: (item: {
    id: string;
    isActive: boolean;
    isValues: boolean;
  }) => void;
}) {
  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold text-text">Thứ tự hiển thị các mục</h3>
      <div className="space-y-3">
        {[...items]
          .sort((a, b) => a.displayOrder - b.displayOrder)
          .map((item, index) => (
            <div
              key={`${item.id ?? item.sectionKey ?? item.valueKey ?? 'layout-item'}-${index}`}
              className={`flex flex-col justify-between gap-3 rounded-2xl border border-border bg-surface p-4 sm:flex-row sm:items-center ${
                item.isActive ? '' : 'opacity-65'
              }`}
            >
              <div className="flex min-w-0 items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary-light text-xs font-bold text-primary-text">
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-text">{item.title}</div>
                  <p className="mt-0.5 text-xs text-text-muted">
                    {item.summary || 'Chưa có mô tả ngắn.'}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  aria-label="Di chuyển mục lên"
                  disabled={disabled || index === 0}
                  onClick={() => onMove(index, -1)}
                  className="rounded-lg border border-border p-2 text-text-secondary hover:bg-hover disabled:opacity-40"
                >
                  <ChevronUp size={15} />
                </button>
                <button
                  type="button"
                  aria-label="Di chuyển mục xuống"
                  disabled={disabled || index === items.length - 1}
                  onClick={() => onMove(index, 1)}
                  className="rounded-lg border border-border p-2 text-text-secondary hover:bg-hover disabled:opacity-40"
                >
                  <ChevronDown size={15} />
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onToggle(item)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium disabled:opacity-50 ${
                    item.isActive
                      ? 'border-success bg-success-light text-success'
                      : 'border-border bg-surface-secondary text-text-muted'
                  }`}
                >
                  {item.isActive ? <Eye size={14} /> : <EyeOff size={14} />}
                  {item.isActive ? 'Đang hiện' : 'Đang ẩn'}
                </button>
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}

function HeroEditor({
  document,
  disabled,
  onHeroChange,
  onContentChange,
}: {
  document: LegalDocumentData;
  disabled: boolean;
  onHeroChange: (patch: Partial<LegalDocumentData['hero']>) => void;
  onContentChange: (patch: Partial<LegalDocumentData['content']>) => void;
}) {
  return (
    <div className="space-y-4 rounded-2xl border border-border bg-surface p-5">
      <h3 className="text-sm font-semibold text-text">Nội dung mở đầu</h3>
      <Input
        label="Nhãn nhỏ"
        value={document.hero.eyebrow}
        disabled={disabled}
        onChange={(event) => onHeroChange({ eyebrow: event.target.value })}
      />
      <Input
        label="Tiêu đề trang"
        required
        value={document.hero.title}
        disabled={disabled}
        onChange={(event) => onHeroChange({ title: event.target.value })}
      />
      <Textarea
        label="Đoạn mô tả ngắn"
        rows={4}
        value={document.hero.description}
        disabled={disabled}
        onChange={(event) => onHeroChange({ description: event.target.value })}
      />
      <Input
        label="Ngày cập nhật gần nhất"
        value={document.hero.lastUpdated}
        disabled={disabled}
        onChange={(event) => onHeroChange({ lastUpdated: event.target.value })}
        placeholder="dd/MM/yyyy"
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="Nhãn nội dung"
          value={document.content.eyebrow}
          disabled={disabled}
          onChange={(event) => onContentChange({ eyebrow: event.target.value })}
        />
        <Input
          label="Tiêu đề khu vực nội dung"
          value={document.content.title}
          disabled={disabled}
          onChange={(event) => onContentChange({ title: event.target.value })}
        />
      </div>
    </div>
  );
}

function ContentEditor({
  sections,
  disabled,
  onAdd,
  onUpdate,
  onDelete,
}: {
  sections: LegalDocumentSection[];
  disabled: boolean;
  onAdd: () => void;
  onUpdate: (sectionId: string, patch: Partial<LegalDocumentSection>) => void;
  onDelete: (section: LegalDocumentSection) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-text">Các mục / điều khoản</h3>
        <Button size="sm" disabled={disabled} onClick={onAdd}>
          <Plus size={15} />
          Thêm mục
        </Button>
      </div>
      {[...sections]
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((section, index) => (
          <div key={section.id} className="space-y-4 rounded-2xl border border-border bg-surface p-5">
            <div className="flex items-center justify-between gap-3">
              <h4 className="text-sm font-semibold text-text">Mục {index + 1}</h4>
              <Button
                variant="danger"
                size="sm"
                disabled={disabled}
                onClick={() => onDelete(section)}
              >
                <Trash2 size={14} />
                Xóa
              </Button>
            </div>
            <Input
              label="Tiêu đề"
              required
              value={section.title}
              disabled={disabled}
              onChange={(event) => onUpdate(section.id, { title: event.target.value })}
            />
            <Input
              label="Mô tả ngắn"
              value={section.summary}
              disabled={disabled}
              onChange={(event) => onUpdate(section.id, { summary: event.target.value })}
            />
            <Textarea
              label="Nội dung (mỗi dòng là một đoạn)"
              rows={Math.min(12, Math.max(4, section.content.length + 1))}
              value={section.content.join('\n')}
              disabled={disabled}
              onChange={(event) =>
                onUpdate(section.id, {
                  content: event.target.value.split(/\r?\n/),
                })
              }
            />
            <label className="inline-flex items-center gap-2 text-sm text-text-secondary">
              <input
                type="checkbox"
                checked={section.isActive}
                disabled={disabled}
                onChange={() => onUpdate(section.id, { isActive: !section.isActive })}
                className="h-4 w-4 accent-primary"
              />
              Hiển thị mục này trên trang khách
            </label>
          </div>
        ))}
    </div>
  );
}

function FooterEditor({
  document,
  disabled,
  onChange,
}: {
  document: LegalDocumentData;
  disabled: boolean;
  onChange: (patch: Partial<LegalDocumentData['footer']>) => void;
}) {
  return (
    <div className="space-y-4 rounded-2xl border border-border bg-surface p-5">
      <h3 className="text-sm font-semibold text-text">Thông tin liên hệ cuối trang</h3>
      <Input
        label="Tiêu đề khối liên hệ"
        value={document.footer.title}
        disabled={disabled}
        onChange={(event) => onChange({ title: event.target.value })}
      />
      <Textarea
        label="Ghi chú cuối trang"
        rows={3}
        value={document.footer.description}
        disabled={disabled}
        onChange={(event) => onChange({ description: event.target.value })}
      />
      <Input
        label="Email tiếp nhận thắc mắc"
        type="email"
        value={document.footer.email}
        disabled={disabled}
        onChange={(event) => onChange({ email: event.target.value })}
      />
    </div>
  );
}

function SeoEditor({
  document,
  disabled,
  onChange,
}: {
  document: LegalDocumentData;
  disabled: boolean;
  onChange: (patch: Partial<LegalDocumentData['seo']>) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="space-y-4 rounded-2xl border border-border bg-surface p-5">
        <h3 className="text-sm font-semibold text-text">SEO</h3>
        <Input
          label="Meta Title"
          hint={`${document.seo.title.length}/70 ký tự khuyến nghị`}
          maxLength={255}
          value={document.seo.title}
          disabled={disabled}
          onChange={(event) => onChange({ title: event.target.value })}
        />
        <Textarea
          label="Meta Description"
          hint={`${document.seo.description.length}/160 ký tự khuyến nghị`}
          rows={3}
          maxLength={320}
          value={document.seo.description}
          disabled={disabled}
          onChange={(event) => onChange({ description: event.target.value })}
        />
        <Input
          label="Keywords"
          value={document.seo.keywords}
          disabled={disabled}
          onChange={(event) => onChange({ keywords: event.target.value })}
        />
        <ImagePicker
          label="Ảnh chia sẻ"
          value={document.seo.ogImageUrl}
          disabled={disabled}
          onChange={(ogImageUrl) => onChange({ ogImageUrl })}
        />
      </div>
      <div className="space-y-2 rounded-2xl border border-border bg-surface p-5">
        <div className="text-xs font-medium text-text-muted">Xem trước tìm kiếm</div>
        <div className="space-y-1 rounded-xl border border-border bg-background p-4">
          <div className="text-xs text-text-muted">https://example.com</div>
          <div className="text-base font-medium text-blue-600 dark:text-blue-400">
            {document.seo.title || document.hero.title}
          </div>
          <p className="line-clamp-2 text-xs text-text-secondary">
            {document.seo.description || document.hero.description}
          </p>
        </div>
      </div>
    </div>
  );
}
