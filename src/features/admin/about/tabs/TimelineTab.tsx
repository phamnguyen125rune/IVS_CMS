'use client';

/* eslint-disable @next/next/no-img-element */

import { Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';
import {
  ClientPageCollectionItem,
  ClientPageEmptyState,
  ClientPageSectionCard,
  LIST_BUTTON_STYLES,
} from '@/components/admin/client-page-management';
import ImagePicker from '@/components/shared/ImagePicker';
import ReorderButtons from '@/components/shared/ReorderButtons';
import { Button, ConfirmDialog, Modal } from '@/components/ui';
import { isSafeUrl } from '@/features/about/about.constants';
import type { AboutSettings, AboutTimelineItem, ReqAboutTimeline } from '@/types/about.type';
import SectionHeaderFields from '../SectionHeaderFields';
import { useAboutCollection } from '../useAboutCollection';

interface TimelineTabProps {
  settings: AboutSettings;
  items: AboutTimelineItem[];
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  onChangeSettings: (patch: Partial<AboutSettings>) => void;
  onChangeItems: (items: AboutTimelineItem[]) => void;
}

const EMPTY_FORM: ReqAboutTimeline = {
  yearLabel: '',
  title: '',
  description: '',
  imageUrl: '',
  isActive: true,
};

export default function TimelineTab({
  settings,
  items,
  canCreate,
  canUpdate,
  canDelete,
  onChangeSettings,
  onChangeItems,
}: TimelineTabProps) {
  const col = useAboutCollection<AboutTimelineItem, ReqAboutTimeline>({
    items,
    onChangeItems,
    getId: (x) => x.timelineId,
    emptyForm: EMPTY_FORM,
    toForm: (x) => ({
      yearLabel: x.yearLabel,
      title: x.title,
      description: x.description,
      imageUrl: x.imageUrl || '',
      displayOrder: x.displayOrder,
      isActive: x.isActive,
    }),
    createItem: (f, timelineId, displayOrder) => ({ ...f, timelineId, displayOrder }),
    updateItem: (existing, f) => ({ ...existing, ...f }),
    validate: (f) =>
      !f.yearLabel.trim() || !f.title.trim() || !f.description.trim()
        ? 'Vui lòng nhập đầy đủ mốc năm, tiêu đề và mô tả.'
        : null,
  });

  return (
    <div className="space-y-3">
      <SectionHeaderFields
        title="Tiêu đề & Bố cục khu vực Lịch sử"
        eyebrow={settings.timelineEyebrow}
        heading={settings.timelineTitle}
        description={settings.timelineDescription}
        bgVariant={settings.timelineBgVariant}
        disabled={!canUpdate}
        onChange={(patch) =>
          onChangeSettings({
            ...(patch.eyebrow !== undefined ? { timelineEyebrow: patch.eyebrow } : {}),
            ...(patch.heading !== undefined ? { timelineTitle: patch.heading } : {}),
            ...(patch.description !== undefined ? { timelineDescription: patch.description } : {}),
            ...(patch.bgVariant !== undefined ? { timelineBgVariant: patch.bgVariant } : {}),
          })
        }
      />

      <ClientPageSectionCard
        title={`Cột mốc (${items.length})`}
        actions={
          canCreate ? (
            <Button size="compact" style={LIST_BUTTON_STYLES.primary} onClick={col.openCreate}>
              <Plus size={14} /> Thêm cột mốc
            </Button>
          ) : undefined
        }
      >
        {items.length === 0 ? (
          <ClientPageEmptyState message="Chưa có mốc lịch sử nào đang hiển thị." />
        ) : (
          <div className="space-y-2">
            {items.map((item, idx) => (
              <ClientPageCollectionItem
                key={item.timelineId}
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
                        onClick={() => col.setDeleteId(item.timelineId)}
                        className="rounded-md border border-border bg-surface p-1.5 text-error hover:bg-error-light"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </>
                }
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span className="shrink-0 rounded-md bg-primary-light px-2.5 py-1 text-xs font-bold tabular-nums text-primary-text">
                    {item.yearLabel}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-text">{item.title}</span>
                      {!item.isActive && <span className="text-xs text-text-muted">· Đang ẩn</span>}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-xs text-text-muted">
                      {item.description}
                    </p>
                    {isSafeUrl(item.imageUrl) && (
                      <img
                        src={item.imageUrl!}
                        alt={item.title}
                        className="mt-2 h-14 w-24 rounded-md border border-border object-cover"
                      />
                    )}
                  </div>
                </div>
              </ClientPageCollectionItem>
            ))}
          </div>
        )}
      </ClientPageSectionCard>

      <Modal
        open={col.modalOpen}
        onClose={() => col.setModalOpen(false)}
        title={col.editing ? 'Chỉnh sửa mốc lịch sử' : 'Thêm mốc lịch sử mới'}
        size="lg"
      >
        <form onSubmit={col.handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-text">
                Năm / Giai đoạn <span className="text-error">*</span>
              </label>
              <input
                type="text"
                value={col.form.yearLabel}
                onChange={(e) => col.setForm({ ...col.form, yearLabel: e.target.value })}
                placeholder="2025"
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text outline-none focus:border-primary"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-text">
                Tiêu đề mốc <span className="text-error">*</span>
              </label>
              <input
                type="text"
                value={col.form.title}
                onChange={(e) => col.setForm({ ...col.form, title: e.target.value })}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text outline-none focus:border-primary"
              />
            </div>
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

          <ImagePicker
            label="Ảnh minh họa (tùy chọn)"
            value={col.form.imageUrl}
            onChange={(url) => col.setForm({ ...col.form, imageUrl: url })}
          />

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
        title="Xóa mốc lịch sử?"
        message="Mốc lịch sử này sẽ bị xóa vĩnh viễn khỏi trang Giới thiệu."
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
