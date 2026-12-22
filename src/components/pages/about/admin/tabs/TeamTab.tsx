'use client';

/* eslint-disable @next/next/no-img-element */

import { Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';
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
    <div className="space-y-4">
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

      <div className="space-y-4 rounded-2xl border border-border bg-surface p-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-text">Thành viên ({items.length})</h3>
          {canCreate && (
            <Button size="sm" onClick={col.openCreate}>
              <Plus size={14} /> Thêm thành viên
            </Button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-text-muted">
            Chưa có thành viên nào đang hiển thị.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {items.map((member, idx) => (
              <div
                key={member.memberId}
                className={`flex items-center gap-3 rounded-xl border border-border bg-background p-3 ${
                  member.isActive ? 'opacity-100' : 'opacity-60'
                }`}
              >
                <img
                  src={member.avatarUrl}
                  alt={member.fullName}
                  className="h-14 w-14 shrink-0 rounded-xl border border-border object-cover"
                />

                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-text">{member.fullName}</div>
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
                          onClick={() => col.handleToggle(member)}
                          className="rounded-lg border border-border p-1.5 text-text-secondary hover:bg-hover"
                        >
                          {member.isActive ? <Eye size={13} /> : <EyeOff size={13} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => col.openEdit(member)}
                          className="rounded-lg border border-border p-1.5 text-primary-text hover:bg-hover"
                        >
                          <Pencil size={13} />
                        </button>
                      </>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => col.setDeleteId(member.memberId)}
                        className="rounded-lg border border-border p-1.5 text-error hover:bg-error-light"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={col.modalOpen}
        onClose={() => col.setModalOpen(false)}
        title={col.editing ? 'Chỉnh sửa thành viên' : 'Thêm thành viên mới'}
        size="lg"
      >
        <form onSubmit={col.handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-text">
                Họ và tên <span className="text-error">*</span>
              </label>
              <input
                type="text"
                value={col.form.fullName}
                onChange={(e) => col.setForm({ ...col.form, fullName: e.target.value })}
                className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-text outline-none focus:border-primary"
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
                className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-text outline-none focus:border-primary"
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
            <label className="mb-1.5 block text-sm font-medium text-text">
              Tiểu sử ngắn
            </label>
            <textarea
              rows={2}
              maxLength={500}
              value={col.form.bio || ''}
              onChange={(e) => col.setForm({ ...col.form, bio: e.target.value })}
              className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-text outline-none focus:border-primary"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <input
              type="email"
              value={col.form.email || ''}
              onChange={(e) => col.setForm({ ...col.form, email: e.target.value })}
              placeholder="Email (ten@congty.vn)"
              className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-text outline-none focus:border-primary"
            />
            <input
              type="text"
              value={col.form.linkedinUrl || ''}
              onChange={(e) => col.setForm({ ...col.form, linkedinUrl: e.target.value })}
              placeholder="LinkedIn URL (https://...)"
              className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-text outline-none focus:border-primary"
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
            <Button variant="outline" onClick={() => col.setModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" loading={col.saving}>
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
        onClose={() => col.setDeleteId(null)}
        onConfirm={col.handleDelete}
      />
    </div>
  );
}
