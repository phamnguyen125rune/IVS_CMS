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
import type { AboutSettings, AboutTeamMember, ReqAboutTeam } from '@/types/about.type';
import SectionHeaderFields from '../SectionHeaderFields';
import { useAboutCollection } from '../useAboutCollection';

interface TeamTabProps {
  settings: AboutSettings;
  items: AboutTeamMember[];
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  onChangeSettings: (patch: Partial<AboutSettings>) => void;
  onChangeItems: (items: AboutTeamMember[]) => void;
}

const EMPTY_FORM: ReqAboutTeam = {
  fullName: '',
  roleTitle: '',
  avatarUrl: '',
  bio: '',
  email: '',
  linkedinUrl: '',
  isActive: true,
};

export default function TeamTab({
  settings,
  items,
  canCreate,
  canUpdate,
  canDelete,
  onChangeSettings,
  onChangeItems,
}: TeamTabProps) {
  const col = useAboutCollection<AboutTeamMember, ReqAboutTeam>({
    items,
    onChangeItems,
    getId: (x) => x.memberId,
    emptyForm: EMPTY_FORM,
    toForm: (x) => ({
      fullName: x.fullName,
      roleTitle: x.roleTitle,
      avatarUrl: x.avatarUrl,
      bio: x.bio || '',
      email: x.email || '',
      linkedinUrl: x.linkedinUrl || '',
      displayOrder: x.displayOrder,
      isActive: x.isActive,
    }),
    createItem: (f, memberId, displayOrder) => ({ ...f, memberId, displayOrder }),
    updateItem: (existing, f) => ({ ...existing, ...f }),
    validate: (f) =>
      !f.fullName.trim() || !f.roleTitle.trim() || !f.avatarUrl.trim()
        ? 'Vui lòng nhập đầy đủ họ tên, chức vụ và ảnh đại diện.'
        : null,
  });

  return (
    <div className="space-y-3">
      <SectionHeaderFields
        title="Tiêu đề & Bố cục khu vực Đội ngũ"
        eyebrow={settings.teamEyebrow}
        heading={settings.teamTitle}
        description={settings.teamDescription}
        bgVariant={settings.teamBgVariant}
        columns={settings.teamColumns}
        columnOptions={[3, 4, 5, 6]}
        disabled={!canUpdate}
        onChange={(patch) =>
          onChangeSettings({
            ...(patch.eyebrow !== undefined ? { teamEyebrow: patch.eyebrow } : {}),
            ...(patch.heading !== undefined ? { teamTitle: patch.heading } : {}),
            ...(patch.description !== undefined ? { teamDescription: patch.description } : {}),
            ...(patch.bgVariant !== undefined ? { teamBgVariant: patch.bgVariant } : {}),
            ...(patch.columns !== undefined ? { teamColumns: patch.columns } : {}),
          })
        }
      />

      <ClientPageSectionCard
        title={`Thành viên (${items.length})`}
        actions={
          canCreate ? (
            <Button size="compact" style={LIST_BUTTON_STYLES.primary} onClick={col.openCreate}>
              <Plus size={14} /> Thêm thành viên
            </Button>
          ) : undefined
        }
      >
        {items.length === 0 ? (
          <ClientPageEmptyState message="Chưa có thành viên nào đang hiển thị." />
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {items.map((member, idx) => (
              <ClientPageCollectionItem
                key={member.memberId}
                hidden={!member.isActive}
                layout="compact"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={member.avatarUrl}
                    alt={member.fullName}
                    className="h-14 w-14 shrink-0 rounded-lg border border-border object-cover"
                  />

                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-text">
                      {member.fullName}
                    </div>
                    <div className="truncate text-xs text-text-muted">{member.roleTitle}</div>
                    <div className="mt-2 flex items-center gap-1">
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
                            title={member.isActive ? 'Ẩn' : 'Hiện'}
                            onClick={() => col.handleToggle(member)}
                            className="rounded-md border border-border bg-surface p-1.5 text-text-secondary hover:bg-hover"
                          >
                            {member.isActive ? <Eye size={13} /> : <EyeOff size={13} />}
                          </button>
                          <button
                            type="button"
                            title="Chỉnh sửa"
                            onClick={() => col.openEdit(member)}
                            className="rounded-md border border-border bg-surface p-1.5 text-primary-text hover:bg-hover"
                          >
                            <Pencil size={13} />
                          </button>
                        </>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          title="Xóa"
                          onClick={() => col.setDeleteId(member.memberId)}
                          className="rounded-md border border-border bg-surface p-1.5 text-error hover:bg-error-light"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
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
        title={col.editing ? 'Chỉnh sửa thành viên' : 'Thêm thành viên mới'}
        size="lg"
      >
        <form onSubmit={col.handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-text">
                Họ và tên <span className="text-error">*</span>
              </label>
              <input
                type="text"
                value={col.form.fullName}
                onChange={(e) => col.setForm({ ...col.form, fullName: e.target.value })}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-text">
                Chức vụ <span className="text-error">*</span>
              </label>
              <input
                type="text"
                value={col.form.roleTitle}
                onChange={(e) => col.setForm({ ...col.form, roleTitle: e.target.value })}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text outline-none focus:border-primary"
              />
            </div>
          </div>

          <ImagePicker
            label="Ảnh đại diện *"
            value={col.form.avatarUrl}
            aspectClass="h-32 w-32"
            onChange={(url) => col.setForm({ ...col.form, avatarUrl: url })}
          />

          <div>
            <label className="mb-1.5 block text-sm font-medium text-text">Tiểu sử ngắn</label>
            <textarea
              rows={2}
              maxLength={500}
              value={col.form.bio || ''}
              onChange={(e) => col.setForm({ ...col.form, bio: e.target.value })}
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text outline-none focus:border-primary"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="email"
              value={col.form.email || ''}
              onChange={(e) => col.setForm({ ...col.form, email: e.target.value })}
              placeholder="Email (ten@congty.vn)"
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text outline-none focus:border-primary"
            />
            <input
              type="text"
              value={col.form.linkedinUrl || ''}
              onChange={(e) => col.setForm({ ...col.form, linkedinUrl: e.target.value })}
              placeholder="LinkedIn URL (https://...)"
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text outline-none focus:border-primary"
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
        title="Xóa thành viên?"
        message="Thành viên này sẽ bị xóa vĩnh viễn khỏi trang Giới thiệu."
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
