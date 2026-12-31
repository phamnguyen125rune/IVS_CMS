/* eslint-disable @next/next/no-img-element */
'use client';

import { Pencil, Trash2 } from 'lucide-react';

import { LIST_BUTTON_STYLES } from '@/components/admin/list-management/button-colors';
import { Button, Modal } from '@/components/ui';
import type { Collaborator } from '@/types/collaborator.type';

interface CollaboratorDetailModalProps {
  collaborator: Collaborator | null;
  busy?: boolean;
  onClose: () => void;
  onEdit: (collaborator: Collaborator) => void;
  onDelete: (collaborator: Collaborator) => void;
}

export default function CollaboratorDetailModal({
  collaborator,
  busy = false,
  onClose,
  onEdit,
  onDelete,
}: CollaboratorDetailModalProps) {
  if (!collaborator) return null;

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      title="Chi tiết đối tác"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              size="compact"
              disabled={busy}
              onClick={() => onEdit(collaborator)}
              style={LIST_BUTTON_STYLES.warning}
              className="hover:brightness-90"
            >
              <Pencil className="h-3.5 w-3.5" />
              Chỉnh sửa
            </Button>

            <Button
              type="button"
              variant="danger"
              size="compact"
              disabled={busy}
              onClick={() => onDelete(collaborator)}
              style={LIST_BUTTON_STYLES.danger}
              className="hover:brightness-90"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Xóa
            </Button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="compact"
            onClick={onClose}
            className="ml-auto"
          >
            Đóng
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-4 rounded-xl bg-surface-secondary p-4">
          <div className="flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-surface p-1.5">
            {collaborator.companyImage ? (
              <img
                src={collaborator.companyImage}
                alt={collaborator.collabName}
                className="max-h-full max-w-full object-contain"
              />
            ) : (
              <span className="text-xs text-text-muted">No image</span>
            )}
          </div>

          <div className="min-w-0">
            <div className="truncate text-lg font-bold text-text">{collaborator.collabName}</div>
            <div className="mt-0.5 text-sm text-text-muted">
              Thứ tự: {collaborator.position} · {collaborator.visible ? 'Đang hiển thị' : 'Đang ẩn'}
            </div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Info label="Thứ tự hiển thị" value={String(collaborator.position)} />
          <Info label="Trạng thái" value={collaborator.visible ? 'Hiển thị' : 'Đang ẩn'} />
          <Info
            label="Ngày tạo"
            value={
              collaborator.createdAt
                ? new Date(collaborator.createdAt).toLocaleDateString('vi-VN')
                : '—'
            }
          />
          <Info label="Mã đối tác" value={`#${collaborator.collabId}`} />
          <div className="sm:col-span-2">
            <Info label="Giới thiệu công ty" value={collaborator.description || 'Chưa có mô tả.'} />
          </div>
        </div>
      </div>
    </Modal>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border p-3">
      <div className="text-xs font-semibold uppercase tracking-wide text-text-muted">{label}</div>
      <div className="mt-1 whitespace-pre-wrap break-words text-sm font-medium text-text">
        {value}
      </div>
    </div>
  );
}
