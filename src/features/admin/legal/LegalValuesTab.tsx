'use client';

import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle,
  Copyright,
  Database,
  Eye,
  EyeOff,
  FileText,
  LockKeyhole,
  Pencil,
  Plus,
  Scale,
  ShieldCheck,
  Trash2,
  UserCheck,
  type LucideIcon,
} from 'lucide-react';
import {
  ClientPageCollectionItem,
  ClientPageEmptyState,
  ClientPageSectionCard,
  LIST_BUTTON_STYLES,
} from '@/components/admin/client-page-management';
import { Button, ConfirmDialog, Input, Modal, Textarea, useToast } from '@/components/ui';
import type { LegalDocumentHighlight, LegalValuesSettings } from '@/types/legal-document.type';

const ICON_OPTIONS: { value: LegalDocumentHighlight['icon']; label: string }[] = [
  { value: 'Database', label: 'Dữ liệu' },
  { value: 'LockKeyhole', label: 'Bảo mật' },
  { value: 'UserCheck', label: 'Người dùng' },
  { value: 'Scale', label: 'Cân bằng' },
  { value: 'Copyright', label: 'Bản quyền' },
  { value: 'AlertCircle', label: 'Cảnh báo' },
  { value: 'FileText', label: 'Tài liệu' },
  { value: 'CheckCircle', label: 'Xác nhận' },
  { value: 'ShieldCheck', label: 'Bảo vệ' },
  { value: 'Eye', label: 'Theo dõi' },
];

const VALUE_ICONS: Record<LegalDocumentHighlight['icon'], LucideIcon> = {
  Database,
  LockKeyhole,
  UserCheck,
  Scale,
  Copyright,
  AlertCircle,
  FileText,
  CheckCircle,
  ShieldCheck,
  Eye,
};

type ValueForm = Omit<LegalDocumentHighlight, 'displayOrder'>;

const EMPTY_FORM: ValueForm = {
  id: '',
  icon: 'Database',
  iconColor: '#2563EB',
  title: '',
  description: '',
  isActive: true,
};

interface LegalValuesTabProps {
  settings: LegalValuesSettings;
  items: LegalDocumentHighlight[];
  disabled: boolean;
  onChangeSettings: (patch: Partial<LegalValuesSettings>) => void;
  onChangeItems: (items: LegalDocumentHighlight[]) => void;
}

export default function LegalValuesTab({
  settings,
  items,
  disabled,
  onChangeSettings,
  onChangeItems,
}: LegalValuesTabProps) {
  const toast = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState<ValueForm>(EMPTY_FORM);

  const orderedItems = [...items].sort((left, right) => left.displayOrder - right.displayOrder);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
    setModalOpen(true);
  };

  const openEdit = (item: LegalDocumentHighlight) => {
    setEditingId(item.id);
    setForm({
      id: item.id,
      icon: item.icon,
      iconColor: item.iconColor,
      title: item.title,
      description: item.description,
      isActive: item.isActive,
    });
    setModalOpen(true);
  };

  const saveForm = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.title.trim() || !form.description.trim()) {
      toast.warning('Vui lòng nhập tiêu đề và mô tả giá trị.');
      return;
    }

    if (editingId) {
      onChangeItems(
        items.map((item) =>
          item.id === editingId
            ? {
                ...item,
                ...form,
                title: form.title.trim(),
                description: form.description.trim(),
              }
            : item
        )
      );
    } else {
      onChangeItems([
        ...items,
        {
          ...form,
          id: `value-${crypto.randomUUID()}`,
          title: form.title.trim(),
          description: form.description.trim(),
          displayOrder: items.length,
        },
      ]);
    }
    setModalOpen(false);
  };

  const moveItem = (index: number, offset: -1 | 1) => {
    const target = index + offset;
    if (target < 0 || target >= orderedItems.length) return;
    const next = [...orderedItems];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    onChangeItems(next.map((value, displayOrder) => ({ ...value, displayOrder })));
  };

  const toggleItem = (item: LegalDocumentHighlight) => {
    onChangeItems(
      items.map((value) => (value.id === item.id ? { ...value, isActive: !value.isActive } : value))
    );
  };

  const confirmDelete = () => {
    onChangeItems(
      items
        .filter((item) => item.id !== deleteId)
        .sort((left, right) => left.displayOrder - right.displayOrder)
        .map((item, displayOrder) => ({ ...item, displayOrder }))
    );
    setDeleteId(null);
  };

  return (
    <div className="space-y-3">
      <ClientPageSectionCard title="Tiêu đề & Bố cục khu vực Giá trị">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <Input
            label="Nhãn nhỏ (values_badge)"
            value={settings.badge}
            disabled={disabled}
            onChange={(event) => onChangeSettings({ badge: event.target.value })}
          />
          <Input
            label="Tiêu đề (values_title)"
            value={settings.title}
            disabled={disabled}
            onChange={(event) => onChangeSettings({ title: event.target.value })}
          />
        </div>
        <Textarea
          label="Mô tả (values_description)"
          rows={3}
          value={settings.description}
          disabled={disabled}
          onChange={(event) => onChangeSettings({ description: event.target.value })}
        />
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-text-secondary">
              Nền khu vực (values_bg_style)
            </label>
            <select
              value={settings.bgStyle}
              disabled={disabled}
              onChange={(event) =>
                onChangeSettings({ bgStyle: event.target.value as LegalValuesSettings['bgStyle'] })
              }
              className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-text disabled:opacity-50"
            >
              <option value="background">Nền chính</option>
              <option value="surface">Nền phụ</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-text-secondary">
              Số cột (values_columns)
            </label>
            <select
              value={settings.columns}
              disabled={disabled}
              onChange={(event) =>
                onChangeSettings({
                  columns: Number(event.target.value) as LegalValuesSettings['columns'],
                })
              }
              className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-text disabled:opacity-50"
            >
              {[2, 3, 4].map((columns) => (
                <option key={columns} value={columns}>
                  {columns} cột
                </option>
              ))}
            </select>
          </div>
        </div>
      </ClientPageSectionCard>

      <ClientPageSectionCard
        title={`Giá trị (${items.length})`}
        actions={
          <Button
            size="compact"
            disabled={disabled}
            style={LIST_BUTTON_STYLES.primary}
            onClick={openCreate}
          >
            <Plus size={14} /> Thêm giá trị
          </Button>
        }
      >
        {orderedItems.length === 0 ? (
          <ClientPageEmptyState message="Chưa có thẻ giá trị nào." />
        ) : (
          <div className="space-y-2">
            {orderedItems.map((item, index) => {
              const Icon = VALUE_ICONS[item.icon] ?? FileText;
              return (
                <ClientPageCollectionItem
                  key={item.id}
                  hidden={!item.isActive}
                  actions={
                    <>
                      <button
                        type="button"
                        title="Lên"
                        aria-label="Di chuyển lên"
                        disabled={disabled || index === 0}
                        onClick={() => moveItem(index, -1)}
                        className="rounded-md border border-border bg-surface p-1.5 text-text-secondary hover:bg-hover disabled:opacity-40"
                      >
                        <ArrowUp size={14} />
                      </button>
                      <button
                        type="button"
                        title="Xuống"
                        aria-label="Di chuyển xuống"
                        disabled={disabled || index === orderedItems.length - 1}
                        onClick={() => moveItem(index, 1)}
                        className="rounded-md border border-border bg-surface p-1.5 text-text-secondary hover:bg-hover disabled:opacity-40"
                      >
                        <ArrowDown size={14} />
                      </button>
                      <button
                        type="button"
                        title={item.isActive ? 'Ẩn' : 'Hiện'}
                        disabled={disabled}
                        onClick={() => toggleItem(item)}
                        className="rounded-md border border-border bg-surface p-1.5 text-text-secondary hover:bg-hover disabled:opacity-40"
                      >
                        {item.isActive ? <Eye size={14} /> : <EyeOff size={14} />}
                      </button>
                      <button
                        type="button"
                        title="Sửa"
                        disabled={disabled}
                        onClick={() => openEdit(item)}
                        className="rounded-md border border-border bg-surface p-1.5 text-primary-text hover:bg-hover disabled:opacity-40"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        title="Xóa"
                        disabled={disabled}
                        onClick={() => setDeleteId(item.id)}
                        className="rounded-md border border-border bg-surface p-1.5 text-error hover:bg-error-light disabled:opacity-40"
                      >
                        <Trash2 size={14} />
                      </button>
                    </>
                  }
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-surface-tertiary"
                      style={{ color: item.iconColor }}
                    >
                      <Icon size={17} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-text">{item.title}</span>
                        {!item.isActive && (
                          <span className="text-xs text-text-muted">· Đang ẩn</span>
                        )}
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-xs text-text-muted">
                        {item.description}
                      </p>
                    </div>
                  </div>
                </ClientPageCollectionItem>
              );
            })}
          </div>
        )}
      </ClientPageSectionCard>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Chỉnh sửa thẻ Giá trị' : 'Thêm thẻ Giá trị mới'}
        size="lg"
      >
        <form onSubmit={saveForm} className="space-y-4">
          <Input
            label="Tiêu đề"
            required
            value={form.title}
            disabled={disabled}
            onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
          />
          <Textarea
            label="Mô tả"
            required
            rows={3}
            value={form.description}
            disabled={disabled}
            onChange={(event) =>
              setForm((current) => ({ ...current, description: event.target.value }))
            }
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-text-secondary">Icon</label>
              <select
                value={form.icon}
                disabled={disabled}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    icon: event.target.value as LegalDocumentHighlight['icon'],
                  }))
                }
                className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-text"
              >
                {ICON_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-text-secondary">
                Màu icon
              </label>
              <input
                type="color"
                value={form.iconColor}
                disabled={disabled}
                onChange={(event) =>
                  setForm((current) => ({ ...current, iconColor: event.target.value }))
                }
                className="h-10 w-full cursor-pointer rounded-lg border border-border bg-surface p-1"
              />
            </div>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-text">
            <input
              type="checkbox"
              checked={form.isActive}
              disabled={disabled}
              onChange={(event) =>
                setForm((current) => ({ ...current, isActive: event.target.checked }))
              }
              className="accent-primary"
            />
            Đang hiện
          </label>
          <div className="flex justify-end gap-2 border-t border-border pt-3">
            <Button
              type="button"
              size="compact"
              style={LIST_BUTTON_STYLES.secondary}
              onClick={() => setModalOpen(false)}
            >
              Hủy
            </Button>
            <Button type="submit" size="compact" style={LIST_BUTTON_STYLES.success}>
              {editingId ? 'Cập nhật' : 'Tạo mới'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteId !== null}
        title="Xóa thẻ giá trị?"
        message="Hành động này không thể hoàn tác. Thẻ giá trị sẽ bị xóa vĩnh viễn sau khi lưu."
        confirmText="Xóa"
        cancelText="Hủy"
        danger
        buttonSize="compact"
        cancelButtonStyle={LIST_BUTTON_STYLES.secondary}
        confirmButtonStyle={LIST_BUTTON_STYLES.danger}
        onClose={() => setDeleteId(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
