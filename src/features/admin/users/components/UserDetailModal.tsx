/* eslint-disable @next/next/no-img-element */

import { KeyRound, Lock, Pencil, Trash2, Unlock } from 'lucide-react';

import { LIST_BUTTON_STYLES } from '@/components/admin/list-management/button-colors';
import { Button, Modal, Skeleton, SkeletonGroup } from '@/components/ui';
import type { UserResponse } from '@/types/user.type';
import { resolveAssetUrl } from '@/utils/asset-url';
import {
  formatDate,
  formatDateTime,
  getGenderLabel,
  getRoleLabel,
  getUserInitial,
} from '../utils/user.utils';

interface UserDetailModalProps {
  user: UserResponse | null;
  userDirectory: UserResponse[];
  loading: boolean;
  isDeleted?: boolean;
  busy?: boolean;
  onClose: () => void;
  onEdit?: (user: UserResponse) => void;
  onToggleLock?: (user: UserResponse) => void;
  onResetPassword?: (user: UserResponse) => void;
  onDelete?: (user: UserResponse) => void;
}

export default function UserDetailModal({
  user,
  userDirectory,
  loading,
  isDeleted = false,
  busy = false,
  onClose,
  onEdit,
  onToggleLock,
  onResetPassword,
  onDelete,
}: UserDetailModalProps) {
  if (!loading && !user) return null;

  const userNames = new Map(userDirectory.map((item) => [item.userId, item.fullName]));
  const showActions = !loading && Boolean(user) && !isDeleted;

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title="Chi tiết người dùng"
      description="Dữ liệu lấy trực tiếp từ API chi tiết User."
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {showActions && user && (
              <>
                {onEdit && (
                  <Button
                    type="button"
                    size="compact"
                    disabled={busy}
                    onClick={() => onEdit(user)}
                    style={LIST_BUTTON_STYLES.warning}
                    className="hover:brightness-90"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Chỉnh sửa
                  </Button>
                )}

                {onToggleLock && (
                  <Button
                    type="button"
                    size="compact"
                    disabled={busy}
                    onClick={() => onToggleLock(user)}
                    style={
                      user.isActive ? LIST_BUTTON_STYLES.dangerLight : LIST_BUTTON_STYLES.success
                    }
                    className="hover:brightness-90"
                  >
                    {user.isActive ? (
                      <>
                        <Lock className="h-3.5 w-3.5" />
                        Khóa
                      </>
                    ) : (
                      <>
                        <Unlock className="h-3.5 w-3.5" />
                        Mở khóa
                      </>
                    )}
                  </Button>
                )}

                {onResetPassword && (
                  <Button
                    type="button"
                    size="compact"
                    disabled={busy}
                    onClick={() => onResetPassword(user)}
                    style={LIST_BUTTON_STYLES.warningLight}
                    className="hover:brightness-90"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    Đặt lại mật khẩu
                  </Button>
                )}

                {onDelete && (
                  <Button
                    type="button"
                    variant="danger"
                    size="compact"
                    disabled={busy}
                    onClick={() => onDelete(user)}
                    style={LIST_BUTTON_STYLES.danger}
                    className="hover:brightness-90"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Xóa
                  </Button>
                )}
              </>
            )}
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
      {loading ? (
        <UserDetailSkeleton />
      ) : user ? (
        <div>
          <div className="mb-6 flex items-center gap-4 rounded-xl bg-surface-secondary p-4">
            {user.avatarUrl ? (
              <img
                src={resolveAssetUrl(user.avatarUrl)}
                alt={user.fullName}
                className="h-16 w-16 rounded-lg object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-primary-light text-xl font-bold text-primary-text">
                {getUserInitial(user.fullName)}
              </div>
            )}

            <div className="min-w-0">
              <div className="truncate text-lg font-bold text-text">{user.fullName}</div>

              <div className="truncate text-sm text-text-muted">{user.email}</div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Info label="Số điện thoại" value={user.phoneNumber || 'Chưa cập nhật'} />

            <Info label="Giới tính" value={getGenderLabel(user.gender)} />

            <Info label="Ngày sinh" value={formatDate(user.dateOfBirth)} />

            <Info label="Trạng thái" value={user.isActive ? 'Hoạt động' : 'Bị khóa'} />

            <Info label="Mã tài khoản" value={user.employeeCode || 'Chưa có mã tài khoản'} />

            <Info label="Nhóm người dùng" value={getRoleLabel(user.role)} />

            <div className="sm:col-span-2">
              <Info label="Địa chỉ" value={user.address || 'Chưa cập nhật'} />
            </div>

            <Info
              label="Tạo"
              value={`${
                user.createdBy ? userNames.get(user.createdBy) || 'Không xác định' : '-'
              } · ${formatDateTime(user.createdAt)}`}
            />

            <Info
              label="Cập nhật"
              value={`${
                user.updatedBy ? userNames.get(user.updatedBy) || 'Không xác định' : '-'
              } · ${formatDateTime(user.updatedAt)}`}
            />
          </div>
        </div>
      ) : null}
    </Modal>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border p-3">
      <div className="text-xs font-semibold uppercase tracking-wide text-text-muted">{label}</div>

      <div className="mt-1 break-words text-sm font-medium text-text">{value}</div>
    </div>
  );
}

function UserDetailSkeleton() {
  return (
    <SkeletonGroup label="Đang tải chi tiết tài khoản...">
      <div className="mb-6 flex items-center gap-4 rounded-xl bg-surface-secondary p-4">
        <Skeleton variant="block" className="h-16 w-16 shrink-0" />

        <div className="min-w-0 flex-1">
          <div className="flex h-7 items-center">
            <Skeleton className="h-5 w-44 rounded-md" />
          </div>
          <div className="flex h-5 items-center">
            <Skeleton className="h-4 w-56 rounded-md" />
          </div>
          <div className="mt-1 flex h-4 items-center">
            <Skeleton className="h-3 w-36 rounded-md" />
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <InfoSkeleton labelWidth="w-24" valueWidth="w-28" />
        <InfoSkeleton labelWidth="w-16" valueWidth="w-14" />
        <InfoSkeleton labelWidth="w-20" valueWidth="w-24" />
        <InfoSkeleton labelWidth="w-20" valueWidth="w-20" />
        <InfoSkeleton labelWidth="w-32" valueWidth="w-12" />
        <InfoSkeleton labelWidth="w-28" valueWidth="w-28" />
        <div className="sm:col-span-2">
          <InfoSkeleton labelWidth="w-16" valueWidth="w-3/4" />
        </div>
        <InfoSkeleton labelWidth="w-12" valueWidth="w-44" />
        <InfoSkeleton labelWidth="w-20" valueWidth="w-44" />
      </div>
    </SkeletonGroup>
  );
}

function InfoSkeleton({ labelWidth, valueWidth }: { labelWidth: string; valueWidth: string }) {
  return (
    <div className="rounded-xl border border-border p-3" aria-hidden="true">
      <div className="flex h-4 items-center">
        <Skeleton className={`h-3 rounded ${labelWidth}`} />
      </div>
      <div className="mt-1 flex h-5 items-center">
        <Skeleton className={`h-4 rounded ${valueWidth}`} />
      </div>
    </div>
  );
}
