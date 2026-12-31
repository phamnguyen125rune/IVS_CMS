'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import {
  ClientPageActionBar,
  ClientPageCollectionItem,
  ClientPageSectionCard,
  ClientPageShell,
  ClientPageSkeleton,
  ClientPageSplitLayout,
  ListTabs,
  LIST_BUTTON_STYLES,
  type ListTabItem,
} from '@/components/admin/client-page-management';
import { useAdminPageHeader } from '@/components/layout/admin/AdminPageHeaderContext';
import ImagePicker from '@/components/shared/ImagePicker';
import { Button, ConfirmDialog, Input, Textarea, useToast } from '@/components/ui';
import { DEFAULT_LEGAL_DOCUMENTS, LEGAL_DOCUMENT_META } from '@/features/legal/legal.constants';
import { getLegalDocument, saveLegalDocument } from '@/services/legal-document.service';
import { permissionService } from '@/services/permission.service';
import type {
  LegalDocumentData,
  LegalDocumentKind,
  LegalDocumentSection,
} from '@/types/legal-document.type';
import LegalDocumentPreviewPane from './LegalDocumentPreviewPane';
import LegalValuesTab from './LegalValuesTab';

type LegalTabKey = 'layout' | 'hero' | 'values' | 'content' | 'footer' | 'seo';

interface LegalDocumentAdminPageProps {
  kind: LegalDocumentKind;
}

export default function LegalDocumentAdminPage({ kind }: LegalDocumentAdminPageProps) {
  const toast = useToast();
  const meta = LEGAL_DOCUMENT_META[kind];

  useAdminPageHeader({
    title: `Quản lý ${meta.label}`,
    description: meta.description,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<LegalTabKey>('layout');
  const [showPreview, setShowPreview] = useState(true);
  const [savedData, setSavedData] = useState<LegalDocumentData>(DEFAULT_LEGAL_DOCUMENTS[kind]);
  const [draft, setDraft] = useState<LegalDocumentData>(DEFAULT_LEGAL_DOCUMENTS[kind]);
  const [canUpdate, setCanUpdate] = useState(false);
  const [pendingDeleteSection, setPendingDeleteSection] = useState<LegalDocumentSection | null>(
    null
  );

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

  const confirmDeleteSection = () => {
    if (!pendingDeleteSection) return;
    const remaining = draft.sections.filter((item) => item.id !== pendingDeleteSection.id);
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
    setPendingDeleteSection(null);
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

  const tabs: ListTabItem[] = [
    { key: 'layout', label: 'Bố cục', count: layoutItems.length },
    { key: 'hero', label: 'Hero / Mở đầu' },
    { key: 'values', label: 'Giá trị', count: draft.highlights.length },
    { key: 'content', label: 'Nội dung', count: draft.sections.length },
    { key: 'footer', label: 'Thông tin liên hệ' },
    { key: 'seo', label: 'SEO' },
  ];

  const editorContent = (
    <>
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
          onHeroChange={(patch) => updateDocument({ hero: { ...draft.hero, ...patch } })}
          onContentChange={(patch) => updateDocument({ content: { ...draft.content, ...patch } })}
        />
      )}
      {activeTab === 'values' && (
        <LegalValuesTab
          settings={draft.values}
          items={draft.highlights}
          disabled={!canUpdate}
          onChangeSettings={(patch) => updateDocument({ values: { ...draft.values, ...patch } })}
          onChangeItems={(highlights) => updateDocument({ highlights })}
        />
      )}
      {activeTab === 'content' && (
        <ContentEditor
          sections={draft.sections}
          disabled={!canUpdate}
          onAdd={addSection}
          onUpdate={updateSection}
          onDelete={(section) => setPendingDeleteSection(section)}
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
    </>
  );

  return (
    <ClientPageShell>
      <ClientPageActionBar
        isDirty={isDirty}
        onSave={canUpdate ? handleSave : undefined}
        saving={saving}
        saveDisabled={!isDirty || loading}
        onDiscard={
          canUpdate
            ? () => {
                setDraft(savedData);
                toast.info('Đã hủy thay đổi.');
              }
            : undefined
        }
        showPreview={showPreview}
        onTogglePreview={() => setShowPreview((value) => !value)}
        liveHref={meta.clientPath}
        onRefresh={() => void loadData()}
        refreshing={loading}
        busy={saving}
      />

      <div className="rounded-lg border border-border bg-surface p-2">
        <ListTabs
          label={`Các khu vực ${meta.label}`}
          tabs={tabs}
          activeTab={activeTab}
          onChange={(key) => setActiveTab(key as LegalTabKey)}
        />
      </div>

      {loading ? (
        <ClientPageSkeleton showPreview={showPreview} cards={3} label="Đang tải cấu hình..." />
      ) : (
        <ClientPageSplitLayout
          showPreview={showPreview}
          editor={editorContent}
          preview={<LegalDocumentPreviewPane document={draft} />}
        />
      )}

      <ConfirmDialog
        open={pendingDeleteSection !== null}
        title="Xóa mục nội dung?"
        message={
          pendingDeleteSection ? `Bạn có chắc muốn xóa mục "${pendingDeleteSection.title}"?` : ''
        }
        confirmText="Xóa"
        cancelText="Hủy"
        danger
        buttonSize="compact"
        cancelButtonStyle={LIST_BUTTON_STYLES.secondary}
        confirmButtonStyle={LIST_BUTTON_STYLES.danger}
        onClose={() => setPendingDeleteSection(null)}
        onConfirm={confirmDeleteSection}
      />
    </ClientPageShell>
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
  onToggle: (item: { id: string; isActive: boolean; isValues: boolean }) => void;
}) {
  return (
    <ClientPageSectionCard
      title="Thứ tự hiển thị các mục"
      description="Sắp xếp thứ tự và bật/tắt các khu vực nội dung hiển thị ngoài trang khách."
    >
      <div className="space-y-2">
        {[...items]
          .sort((a, b) => a.displayOrder - b.displayOrder)
          .map((item, index) => (
            <ClientPageCollectionItem
              key={`${item.id ?? item.sectionKey ?? item.valueKey ?? 'layout-item'}-${index}`}
              hidden={!item.isActive}
              actions={
                <>
                  <button
                    type="button"
                    aria-label="Di chuyển mục lên"
                    disabled={disabled || index === 0}
                    onClick={() => onMove(index, -1)}
                    className="rounded-md border border-border bg-surface p-1.5 text-text-secondary hover:bg-hover disabled:opacity-40"
                  >
                    <ChevronUp size={15} />
                  </button>
                  <button
                    type="button"
                    aria-label="Di chuyển mục xuống"
                    disabled={disabled || index === items.length - 1}
                    onClick={() => onMove(index, 1)}
                    className="rounded-md border border-border bg-surface p-1.5 text-text-secondary hover:bg-hover disabled:opacity-40"
                  >
                    <ChevronDown size={15} />
                  </button>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onToggle(item)}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium disabled:opacity-50 ${
                      item.isActive
                        ? 'border-success bg-success-light text-success'
                        : 'border-border bg-surface text-text-muted hover:bg-hover'
                    }`}
                  >
                    {item.isActive ? <Eye size={14} /> : <EyeOff size={14} />}
                    {item.isActive ? 'Đang hiện' : 'Đang ẩn'}
                  </button>
                </>
              }
            >
              <div className="flex min-w-0 items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary-light text-xs font-bold tabular-nums text-primary-text">
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-text">{item.title}</div>
                  <p className="mt-0.5 text-xs text-text-muted">
                    {item.summary || 'Chưa có mô tả ngắn.'}
                  </p>
                </div>
              </div>
            </ClientPageCollectionItem>
          ))}
      </div>
    </ClientPageSectionCard>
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
    <ClientPageSectionCard title="Nội dung mở đầu">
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
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
    </ClientPageSectionCard>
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
    <div className="space-y-3">
      <ClientPageSectionCard
        title="Các mục / điều khoản"
        actions={
          <Button
            size="compact"
            disabled={disabled}
            style={LIST_BUTTON_STYLES.primary}
            onClick={onAdd}
          >
            <Plus size={14} />
            Thêm mục
          </Button>
        }
      >
        <p className="text-xs text-text-muted">
          Mỗi dòng trong ô Nội dung sẽ hiển thị thành một đoạn riêng trên trang khách.
        </p>
      </ClientPageSectionCard>

      {[...sections]
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((section, index) => (
          <ClientPageSectionCard
            key={section.id}
            title={`Mục ${index + 1}`}
            actions={
              <Button
                variant="primary"
                size="compact"
                disabled={disabled}
                style={LIST_BUTTON_STYLES.danger}
                onClick={() => onDelete(section)}
              >
                <Trash2 size={14} />
                Xóa
              </Button>
            }
          >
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
          </ClientPageSectionCard>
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
    <ClientPageSectionCard title="Thông tin liên hệ cuối trang">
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
    </ClientPageSectionCard>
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
    <div className="space-y-3">
      <ClientPageSectionCard title="SEO">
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
      </ClientPageSectionCard>

      <ClientPageSectionCard title="Xem trước tìm kiếm">
        <div className="space-y-1 rounded-md border border-border bg-background p-3">
          <div className="text-xs text-text-muted">https://example.com</div>
          <div className="text-base font-medium text-blue-600 dark:text-blue-400">
            {document.seo.title || document.hero.title}
          </div>
          <p className="line-clamp-2 text-xs text-text-secondary">
            {document.seo.description || document.hero.description}
          </p>
        </div>
      </ClientPageSectionCard>
    </div>
  );
}
