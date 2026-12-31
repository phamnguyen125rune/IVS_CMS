'use client';

import { Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';
import {
  ClientPageCollectionItem,
  ClientPageEmptyState,
  ClientPageSectionCard,
  LIST_BUTTON_STYLES,
} from '@/components/admin/client-page-management';
import ReorderButtons from '@/components/shared/ReorderButtons';
import { Button, ConfirmDialog, Modal } from '@/components/ui';
import { getAboutColorThemeClass, getAboutIconComponent } from '@/features/about/about.constants';
import type { AboutSettings, AboutValueItem, ReqAboutValue } from '@/types/about.type';
import AboutColorPicker from '../AboutColorPicker';
import AboutIconPicker from '../AboutIconPicker';
import SectionHeaderFields from '../SectionHeaderFields';
import { useAboutCollection } from '../useAboutCollection';

interface ValuesTabProps {
  settings: AboutSettings;
  items: AboutValueItem[];
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  onChangeSettings: (patch: Partial<AboutSettings>) => void;
  onChangeItems: (items: AboutValueItem[]) => void;
}

const EMPTY_FORM: ReqAboutValue = {
  iconKey: 'Target',
  colorTheme: 'blue',
  title: '',
  description: '',
  isActive: true,
};

export default function ValuesTab({
  settings,
  items,
  canCreate,
  canUpdate,
  canDelete,
  onChangeSettings,
  onChangeItems,
}: ValuesTabProps) {
  const col = useAboutCollection<AboutValueItem, ReqAboutValue>({
    items,
    onChangeItems,
    getId: (x) => x.valueId,
    emptyForm: EMPTY_FORM,
    toForm: (x) => ({
      iconKey: x.iconKey,
      colorTheme: x.colorTheme,
      title: x.title,
      description: x.description,
      displayOrder: x.displayOrder,
      isActive: x.isActive,
    }),
    createItem: (f, valueId, displayOrder) => ({ ...f, valueId, displayOrder }),
    updateItem: (existing, f) => ({ ...existing, ...f }),
    validate: (f) =>
      !f.title.trim() || !f.description.trim() ? 'Vui lòng nhập đầy đủ tiêu đề và mô tả.' : null,
  });

  return (
    <div className="space-y-3">
      <SectionHeaderFields
        title="Tiêu đề & Bố cục khu vực Giá trị"
        eyebrow={settings.valuesEyebrow}
        heading={settings.valuesTitle}
        description={settings.valuesDescription}
        bgVariant={settings.valuesBgVariant}
        columns={settings.valuesColumns}
        columnOptions={[2, 3, 4]}
        disabled={!canUpdate}
        onChange={(patch) =>
          onChangeSettings({
            ...(patch.eyebrow !== undefined ? { valuesEyebrow: patch.eyebrow } : {}),
            ...(patch.heading !== undefined ? { valuesTitle: patch.heading } : {}),
            ...(patch.description !== undefined ? { valuesDescription: patch.description } : {}),
            ...(patch.bgVariant !== undefined ? { valuesBgVariant: patch.bgVariant } : {}),
            ...(patch.columns !== undefined ? { valuesColumns: patch.columns } : {}),
          })
        }
      />

      <ClientPageSectionCard
        title={`Giá trị (${items.length})`}
        actions={
          canCreate ? (
            <Button size="compact" style={LIST_BUTTON_STYLES.primary} onClick={col.openCreate}>
              <Plus size={14} /> Thêm giá trị
            </Button>
          ) : undefined
        }
      >
        {items.length === 0 ? (
          <ClientPageEmptyState message="Chưa có thẻ giá trị nào đang hiển thị." />
        ) : (
          <div className="space-y-2">
            {items.map((item, idx) => {
              const Icon = getAboutIconComponent(item.iconKey);
              return (
                <ClientPageCollectionItem
                  key={item.valueId}
                  hidden={!item.isActive}
                  actions={
                    <>
                      <ReorderButtons
                        index={idx}
                        total={items.length}
                        disabled={!canUpdate}
                        onMove={col.handleMove}
                      />
                      {canUpdate && (
                        <>
                          <button
                            type="button"
                            title={item.isActive ? 'Ẩn' : 'Hiện'}
                            onClick={() => col.handleToggle(item)}
                            className="rounded-md border border-border bg-surface p-1.5 text-text-secondary hover:bg-hover"
                          >
                            {item.isActive ? <Eye size={14} /> : <EyeOff size={14} />}
                          </button>
                          <button
                            type="button"
                            title="Chỉnh sửa"
                            onClick={() => col.openEdit(item)}
                            className="rounded-md border border-border bg-surface p-1.5 text-primary-text hover:bg-hover"
                          >
                            <Pencil size={14} />
                          </button>
                        </>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          title="Xóa"
                          onClick={() => col.setDeleteId(item.valueId)}
                          className="rounded-md border border-border bg-surface p-1.5 text-error hover:bg-error-light"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </>
                  }
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${getAboutColorThemeClass(item.colorTheme)}`}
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
        open={col.modalOpen}
        onClose={() => col.setModalOpen(false)}
        title={col.editing ? 'Chỉnh sửa thẻ Giá trị' : 'Thêm thẻ Giá trị mới'}
        size="lg"
      >
        <form onSubmit={col.handleSave} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-text">
              Tiêu đề <span className="text-error">*</span>
            </label>
            <input
              type="text"
              value={col.form.title}
              onChange={(e) => col.setForm({ ...col.form, title: e.target.value })}
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-text">
              Mô tả <span className="text-error">*</span>
            </label>
            <textarea
              rows={3}
              value={col.form.description}
              onChange={(e) => col.setForm({ ...col.form, description: e.target.value })}
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-text">Màu chủ đề Icon</label>
            <AboutColorPicker
              value={col.form.colorTheme}
              onChange={(colorTheme) => col.setForm({ ...col.form, colorTheme })}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-text">Chọn Icon</label>
            <AboutIconPicker
              value={col.form.iconKey}
              colorTheme={col.form.colorTheme}
              onChange={(iconKey) => col.setForm({ ...col.form, iconKey })}
            />
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-text">
            <input
              type="checkbox"
              checked={col.form.isActive}
              onChange={(e) => col.setForm({ ...col.form, isActive: e.target.checked })}
              className="accent-primary"
            />
            Đang hiện
          </label>

          <div className="flex justify-end gap-2 border-t border-border pt-3">
            <Button
              size="compact"
              style={LIST_BUTTON_STYLES.secondary}
              onClick={() => col.setModalOpen(false)}
            >
              Hủy
            </Button>
            <Button
              type="submit"
              size="compact"
              style={LIST_BUTTON_STYLES.success}
              loading={col.saving}
            >
              {col.editing ? 'Cập nhật' : 'Tạo mới'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={col.deleteId !== null}
        title="Xóa thẻ giá trị?"
        message="Hành động này không thể hoàn tác. Thẻ giá trị sẽ bị xóa vĩnh viễn."
        confirmText="Xóa"
        cancelText="Hủy"
        danger
        loading={col.saving}
        buttonSize="compact"
        cancelButtonStyle={LIST_BUTTON_STYLES.secondary}
        confirmButtonStyle={LIST_BUTTON_STYLES.danger}
        onClose={() => col.setDeleteId(null)}
        onConfirm={col.handleDelete}
      />
    </div>
  );
}
