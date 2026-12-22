/* eslint-disable @next/next/no-img-element */

import {
  ChevronLeft,
  ChevronRight,
  Edit,
  Eye,
  FileUser,
  KeyRound,
  Loader2,
  Lock,
  RotateCcw,
  Trash2,
  Unlock,
} from 'lucide-react';
import { UserResponse } from '@/types/user.type';
import { resolveAssetUrl } from '@/utils/asset-url';
import {
  formatDateTime,
  getRoleLabel,
  getUserInitial,
  isProfileComplete,
} from '../utils/user.utils';
import { UserConfirmAction } from '../hooks/useUsers';

interface UserTableProps {
  users: UserResponse[];
  userDirectory: UserResponse[];
  total: number;
  loading: boolean;
  showDeleted: boolean;
  rowsPerPage: number;
  currentPage: number;
  totalPages: number;
  onRowsPerPageChange: (value: number) => void;
  onPageChange: (value: number) => void;
  onDetail: (user: UserResponse) => void;
  onEdit: (user: UserResponse) => void;
  onConfirm: (action: UserConfirmAction) => void;
  isSecurityActionDisabled: (user: UserResponse) => boolean;
}

export default function UserTable({
  users,
  userDirectory,
  total,
  loading,
  showDeleted,
  rowsPerPage,
  currentPage,
  totalPages,
  onRowsPerPageChange,
  onPageChange,
  onDetail,
  onEdit,
  onConfirm,
  isSecurityActionDisabled,
}: UserTableProps) {
  const rangeStart = total === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1;
  const rangeEnd = Math.min(currentPage * rowsPerPage, total);
  const userNames = new Map(userDirectory.map((user) => [user.userId, user.fullName]));

  return (
    <>
      {/* Pagination toolbar */}
      <div
        className="mb-3 flex min-w-0 flex-col gap-3 text-sm sm:flex-row sm:flex-wrap sm:items-center sm:justify-end sm:gap-5"
        style={{ color: 'var(--text-secondary)' }}
      >
        <label className="flex shrink-0 items-center gap-2">
          <span className="whitespace-nowrap">Số dòng/trang:</span>

          <select
            value={rowsPerPage}
            onChange={(event) => onRowsPerPageChange(Number(event.target.value))}
            className="rounded-lg border bg-white px-2 py-1.5 outline-none"
            style={{
              borderColor: 'var(--border)',
              background: 'var(--surface)',
              color: 'var(--text)',
            }}
          >
            {[5, 10, 15, 20].map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>

        <div className="flex min-w-0 items-center justify-between gap-3 sm:justify-start">
          <span className="whitespace-nowrap">
            {rangeStart} - {rangeEnd} của {total}
          </span>

          <div className="flex shrink-0 items-center gap-1">
            <IconButton
              label="Trang trước"
              disabled={currentPage === 1}
              onClick={() => onPageChange(Math.max(1, currentPage - 1))}
            >
              <ChevronLeft size={16} />
            </IconButton>

            <IconButton
              label="Trang sau"
              disabled={currentPage >= totalPages}
              onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
            >
              <ChevronRight size={16} />
            </IconButton>
          </div>
        </div>
      </div>

      {/* Responsive data table */}
      <div
        className="w-full min-w-0 max-w-full overflow-x-auto overscroll-x-contain rounded-lg border"
        style={{
          borderColor: 'var(--border)',
          background: 'var(--surface)',
          WebkitOverflowScrolling: 'touch',
        }}
      >
        <table className="w-full min-w-[980px] table-auto text-sm 2xl:min-w-0">
          <thead>
            <tr
              className="border-b"
              style={{
                borderColor: 'var(--border)',
                background: 'var(--surface-secondary)',
              }}
            >
              <HeaderCell className="min-w-[210px]">Người dùng</HeaderCell>
              <HeaderCell className="min-w-[80px]">Mã NV</HeaderCell>
              <HeaderCell className="min-w-[105px]">Vai trò</HeaderCell>
              <HeaderCell className="min-w-[120px]">Hồ sơ</HeaderCell>
              <HeaderCell className="min-w-[105px]">Trạng thái</HeaderCell>
              <HeaderCell className="min-w-[145px]">Tạo bởi</HeaderCell>
              <HeaderCell className="min-w-[145px]">Cập nhật</HeaderCell>
              <HeaderCell className="min-w-[150px]" align="right">
                Hành động
              </HeaderCell>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td
                  colSpan={8}
                  className="px-5 py-10 text-center"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <Loader2 className="mx-auto mb-2 animate-spin" size={20} />
                  Đang tải danh sách người dùng...
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  className="px-5 py-12 text-center"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {showDeleted
                    ? 'Chưa có tài khoản nào trong danh sách đã xóa.'
                    : 'Chưa tìm thấy người dùng nào.'}
                </td>
              </tr>
            ) : (
              users.map((user) => {
                const securityDisabled = isSecurityActionDisabled(user);

                return (
                  <tr
                    key={user.userId}
                    className="border-t transition-colors hover:bg-slate-50"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    {/* Người dùng */}
                    <td className="min-w-[210px] px-3 py-3 sm:px-4 lg:px-5 lg:py-3.5">
                      <div className="flex min-w-0 items-center gap-3">
                        {user.avatarUrl ? (
                          <img
                            src={resolveAssetUrl(user.avatarUrl)}
                            className="h-9 w-9 shrink-0 rounded-lg object-cover"
                            alt={user.fullName}
                          />
                        ) : (
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-sm font-bold text-blue-700">
                            {getUserInitial(user.fullName)}
                          </div>
                        )}

                        <div className="min-w-0">
                          <div
                            className="truncate font-medium"
                            style={{ color: 'var(--text)' }}
                            title={user.fullName}
                          >
                            {user.fullName}
                          </div>

                          <div
                            className="truncate text-xs"
                            style={{ color: 'var(--text-muted)' }}
                            title={user.email}
                          >
                            {user.email}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Mã nhân viên */}
                    <td
                      className="whitespace-nowrap px-3 py-3 font-mono text-xs sm:px-4 lg:px-5 lg:py-3.5"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {user.employeeCode || '-'}
                    </td>

                    {/* Vai trò */}
                    <td className="whitespace-nowrap px-3 py-3 sm:px-4 lg:px-5 lg:py-3.5">
                      <span
                        className="rounded-full px-2.5 py-1 text-xs font-medium"
                        style={{
                          background: 'var(--surface-tertiary)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        {getRoleLabel(user.role)}
                      </span>
                    </td>

                    {/* Hồ sơ */}
                    <td className="whitespace-nowrap px-3 py-3 sm:px-4 lg:px-5 lg:py-3.5">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
                        style={{
                          background: isProfileComplete(user)
                            ? 'var(--success-light)'
                            : 'var(--warning-light)',
                          color: isProfileComplete(user) ? 'var(--success)' : 'var(--warning)',
                        }}
                      >
                        <FileUser size={13} />
                        {isProfileComplete(user) ? 'Đã cập nhật' : 'Chưa đầy đủ'}
                      </span>
                    </td>

                    {/* Trạng thái */}
                    <td className="whitespace-nowrap px-3 py-3 sm:px-4 lg:px-5 lg:py-3.5">
                      <span
                        className="flex w-fit items-center gap-1.5 text-xs font-medium"
                        style={{
                          color: showDeleted
                            ? 'var(--error)'
                            : user.isActive
                              ? 'var(--success)'
                              : 'var(--warning)',
                        }}
                      >
                        <span
                          className="h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{
                            background: showDeleted
                              ? 'var(--error)'
                              : user.isActive
                                ? 'var(--success)'
                                : 'var(--warning)',
                          }}
                        />

                        {showDeleted ? 'Đã xóa' : user.isActive ? 'Hoạt động' : 'Bị khóa'}
                      </span>
                    </td>

                    {/* Tạo bởi */}
                    <td className="px-3 py-3 sm:px-4 lg:px-5 lg:py-3.5">
                      <AuditInfo
                        by={user.createdBy}
                        at={user.createdAt}
                        userNames={userNames}
                      />
                    </td>

                    {/* Cập nhật */}
                    <td className="px-3 py-3 sm:px-4 lg:px-5 lg:py-3.5">
                      <AuditInfo
                        by={user.updatedBy}
                        at={user.updatedAt}
                        userNames={userNames}
                      />
                    </td>

                    {/* Hành động */}
                    <td className="whitespace-nowrap px-3 py-3 sm:px-4 lg:px-5 lg:py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        {!showDeleted && (
                          <IconButton label="Xem chi tiết" onClick={() => onDetail(user)}>
                            <Eye size={14} />
                          </IconButton>
                        )}

                        {showDeleted ? (
                          <>
                            <IconButton
                              label="Khôi phục tài khoản"
                              onClick={() =>
                                onConfirm({
                                  type: 'restore',
                                  user,
                                })
                              }
                            >
                              <RotateCcw size={14} />
                            </IconButton>

                            <IconButton
                              label="Xóa vĩnh viễn"
                              disabled={securityDisabled}
                              onClick={() =>
                                onConfirm({
                                  type: 'hard-delete',
                                  user,
                                })
                              }
                            >
                              <Trash2 size={14} />
                            </IconButton>
                          </>
                        ) : (
                          <>
                            <IconButton label="Chỉnh sửa" onClick={() => onEdit(user)}>
                              <Edit size={14} />
                            </IconButton>

                            <IconButton
                              label={user.isActive ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
                              disabled={securityDisabled}
                              onClick={() =>
                                onConfirm({
                                  type: 'status',
                                  user,
                                })
                              }
                            >
                              {user.isActive ? <Lock size={14} /> : <Unlock size={14} />}
                            </IconButton>

                            <IconButton
                              label="Reset mật khẩu"
                              disabled={securityDisabled}
                              onClick={() =>
                                onConfirm({
                                  type: 'reset-password',
                                  user,
                                })
                              }
                            >
                              <KeyRound size={14} />
                            </IconButton>

                            <IconButton
                              label="Xóa mềm"
                              disabled={securityDisabled}
                              onClick={() =>
                                onConfirm({
                                  type: 'soft-delete',
                                  user,
                                })
                              }
                            >
                              <Trash2 size={14} />
                            </IconButton>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

function HeaderCell({
  children,
  align = 'left',
  className = '',
}: {
  children: React.ReactNode;
  align?: 'left' | 'right';
  className?: string;
}) {
  return (
    <th
      className={`px-3 py-3 text-xs font-semibold uppercase tracking-wide sm:px-4 lg:px-5 ${
        align === 'right' ? 'text-right' : 'text-left'
      } ${className}`}
      style={{ color: 'var(--text-muted)' }}
    >
      {children}
    </th>
  );
}

function IconButton({
  label,
  disabled,
  children,
  onClick,
}: {
  label: string;
  disabled?: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      title={label}
      aria-label={label}
      className="shrink-0 rounded-lg border p-1.5 text-slate-400 transition-colors hover:bg-slate-50 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-40"
      style={{
        borderColor: 'var(--border)',
        color: 'var(--text-muted)',
      }}
    >
      {children}
    </button>
  );
}

function AuditInfo({
  by,
  at,
  userNames,
}: {
  by: number | null;
  at: string | null;
  userNames: Map<number, string>;
}) {
  return (
    <div className="min-w-28">
      <div
        className="truncate text-xs font-semibold"
        style={{ color: 'var(--text-secondary)' }}
      >
        {by ? userNames.get(by) || 'Không xác định' : '-'}
      </div>

      <div
        className="mt-1 whitespace-nowrap text-xs"
        style={{ color: 'var(--text-muted)' }}
      >
        {formatDateTime(at)}
      </div>
    </div>
  );
}
