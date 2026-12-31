'use client';

import { FormEvent, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';

import { LIST_BUTTON_STYLES } from '@/components/admin/list-management';
import { useToast } from '@/components/ui';
import { Skeleton } from '@/components/ui/Skeleton';
import { RolePermissions } from '@/types';

interface RoleListProps {
  roles: RolePermissions[];
  selectedRole: RolePermissions | null;
  loading: boolean;
  saving: boolean;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onSelectRole: (role: RolePermissions) => void;
  onCreate: () => void;
  onEdit: (role: RolePermissions) => void;
  onDelete: (role: RolePermissions) => void;
}

export default function RoleList({
  roles,
  selectedRole,
  loading,
  saving,
  collapsed,
  onToggleCollapsed,
  onSelectRole,
  onCreate,
  onEdit,
  onDelete,
}: RoleListProps) {
  const toast = useToast();
  const [searchInput, setSearchInput] = useState('');
  const [searchKeyword, setSearchKeyword] = useState('');

  const normalizedSearch = searchKeyword.trim().toLowerCase();
  const filteredRoles = roles.filter((role) => {
    if (!normalizedSearch) return true;
    return (
      role.roleName.toLowerCase().includes(normalizedSearch) ||
      (role.roleDescription ?? '').toLowerCase().includes(normalizedSearch)
    );
  });

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSearchKeyword(searchInput.trim());
  };

  const handleEditSelected = () => {
    if (!selectedRole) {
      toast.warning('Vui lòng chọn một nhóm để chỉnh sửa.');
      return;
    }
    onEdit(selectedRole);
  };

  const handleDeleteSelected = () => {
    if (!selectedRole) {
      toast.warning('Vui lòng chọn một nhóm để xóa.');
      return;
    }
    onDelete(selectedRole);
  };

  return (
    <aside
      className={`min-w-0 rounded-lg border border-border bg-surface ${
        collapsed ? 'shrink-0 px-3 py-2.5' : 'flex min-h-0 flex-col overflow-hidden p-3 lg:h-full'
      }`}
    >
      <div
        className={`flex shrink-0 ${
          collapsed ? 'flex-wrap items-center gap-2.5' : 'items-center gap-2'
        }`}
      >
        <button
          type="button"
          className="
            inline-flex h-8 shrink-0 items-center justify-center gap-1 rounded-lg
            border border-border bg-surface px-2.5 text-xs font-medium
            text-text transition-colors hover:bg-hover focus-visible:outline-none
            focus-visible:ring-2 focus-visible:ring-primary/30
          "
          onClick={onToggleCollapsed}
          aria-expanded={!collapsed}
          aria-controls="role-list-panel-content"
          aria-label={collapsed ? 'Mở rộng danh sách nhóm' : 'Thu gọn danh sách nhóm'}
          title={collapsed ? 'Mở rộng danh sách nhóm' : 'Thu gọn danh sách nhóm'}
        >
          {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
          <span>{collapsed ? 'Mở danh sách' : 'Thu gọn'}</span>
        </button>

        <div className="flex min-w-0 flex-1 items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-surface-secondary text-text-secondary">
            <Users size={16} />
          </div>

          <div className="min-w-0 flex-1">
            {collapsed ? (
              <div className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                  Nhóm đang chọn:
                </span>
                <span className="whitespace-normal break-words text-sm font-medium text-text">
                  {selectedRole?.roleName ?? 'Chưa chọn nhóm'}
                </span>
              </div>
            ) : (
              <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                <h2 className="text-sm font-semibold text-text">Danh sách nhóm</h2>
                <span className="text-xs text-text-muted">
                  {filteredRoles.length} / {roles.length} nhóm
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {!collapsed && (
        <p className="mt-2 shrink-0 text-xs text-text-muted">
          Chọn nhóm để xem và quản lý thành viên.
        </p>
      )}

      <div
        id="role-list-panel-content"
        hidden={collapsed}
        className={
          collapsed ? '' : 'mt-2.5 flex min-h-0 flex-1 flex-col border-t border-border pt-2.5'
        }
      >
        {selectedRole && (
          <div className="mb-2 shrink-0 rounded-md border border-border bg-surface-secondary px-3 py-1.5 text-sm text-text-secondary">
            Đang chọn <span className="font-semibold text-text">{selectedRole.roleName}</span>
          </div>
        )}

        <div className="mb-2 flex shrink-0 flex-wrap items-center gap-1.5">
          <button
            type="button"
            style={LIST_BUTTON_STYLES.primary}
            disabled={saving}
            onClick={onCreate}
            className="
              inline-flex h-8 shrink-0 items-center justify-center gap-1 rounded-md
              px-2.5 text-xs font-medium whitespace-nowrap
              transition hover:brightness-90 focus-visible:outline-none
              focus-visible:ring-2 focus-visible:ring-primary/40
              disabled:cursor-not-allowed disabled:opacity-50
            "
          >
            <Plus size={13} aria-hidden="true" />
            Thêm nhóm
          </button>

          <button
            type="button"
            style={LIST_BUTTON_STYLES.warning}
            disabled={saving}
            onClick={handleEditSelected}
            className="
              inline-flex h-8 shrink-0 items-center justify-center gap-1 rounded-md
              px-2.5 text-xs font-medium whitespace-nowrap
              transition hover:brightness-90 focus-visible:outline-none
              focus-visible:ring-2 focus-visible:ring-primary/40
              disabled:cursor-not-allowed disabled:opacity-50
            "
          >
            <Pencil size={13} aria-hidden="true" />
            Sửa
          </button>

          <button
            type="button"
            style={LIST_BUTTON_STYLES.danger}
            disabled={saving}
            onClick={handleDeleteSelected}
            className="
              inline-flex h-8 shrink-0 items-center justify-center gap-1 rounded-md
              px-2.5 text-xs font-medium whitespace-nowrap
              transition hover:brightness-90 focus-visible:outline-none
              focus-visible:ring-2 focus-visible:ring-primary/40
              disabled:cursor-not-allowed disabled:opacity-50
            "
          >
            <Trash2 size={13} aria-hidden="true" />
            Xóa
          </button>
        </div>

        <form className="flex shrink-0 items-center gap-2" onSubmit={handleSearch}>
          <label htmlFor="role-list-search" className="relative block min-w-0 flex-1">
            <span className="sr-only">Tìm theo tên nhóm</span>
            <Search
              size={15}
              aria-hidden="true"
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted"
            />
            <input
              id="role-list-search"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Tìm theo tên nhóm..."
              className="
                h-9 w-full rounded-lg border border-border bg-surface
                pl-8 pr-2.5 text-sm text-text outline-none transition
                placeholder:text-text-placeholder focus:border-primary focus:ring-2 focus:ring-primary/20
              "
            />
          </label>

          <button
            type="submit"
            style={LIST_BUTTON_STYLES.primary}
            className="
              inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg
              px-3.5 text-sm font-medium whitespace-nowrap
              transition hover:brightness-90 focus-visible:outline-none
              focus-visible:ring-2 focus-visible:ring-primary/40
            "
          >
            <Search size={14} aria-hidden="true" />
            Tìm kiếm
          </button>
        </form>

        <div className="mt-2.5 max-h-72 min-h-0 flex-1 overflow-auto rounded-md border border-border bg-surface lg:max-h-none">
          <table className="w-full table-fixed border-collapse text-sm">
            <thead className="sticky top-0 z-10 bg-surface-secondary shadow-[inset_0_-1px_0_var(--border)]">
              <tr>
                <th className="px-3 py-2 text-center text-xs font-semibold uppercase tracking-wide text-text-muted">
                  Nhóm
                </th>
                <th className="w-12 px-1 py-2 text-center text-xs font-semibold uppercase tracking-wide text-text-muted">
                  SL
                </th>
                <th className="w-28 px-2 py-2 text-center text-xs font-semibold uppercase tracking-wide text-text-muted">
                  Trạng thái
                </th>
              </tr>
            </thead>

            <tbody>
              {loading && roles.length === 0 ? (
                Array.from({ length: 6 }, (_, index) => (
                  <tr
                    key={`role-skeleton-${index}`}
                    aria-hidden="true"
                    className="border-t border-border"
                  >
                    <td className="px-3 py-2">
                      <Skeleton inline className="h-4 w-28" />
                      <Skeleton inline className="mt-1 h-3 w-40" />
                    </td>
                    <td className="px-1 py-2 text-center">
                      <Skeleton inline className="h-4 w-6" />
                    </td>
                    <td className="px-2 py-2 text-center">
                      <Skeleton inline className="h-6 w-20" />
                    </td>
                  </tr>
                ))
              ) : filteredRoles.length > 0 ? (
                filteredRoles.map((role) => {
                  const isSelected = selectedRole?.roleId === role.roleId;
                  const roleDescription = role.roleDescription?.trim() || 'Chưa có mô tả';

                  return (
                    <tr
                      key={role.roleId}
                      className={`border-t border-border transition-colors hover:bg-hover ${
                        isSelected ? 'bg-surface-secondary' : ''
                      }`}
                    >
                      <td className="px-3 py-2 text-left text-text">
                        <span className="block truncate text-sm font-medium">{role.roleName}</span>
                        <span
                          className="mt-0.5 block truncate text-xs text-text-muted"
                          title={roleDescription}
                        >
                          {roleDescription}
                        </span>
                      </td>
                      <td className="px-1 py-2 text-center text-sm text-text-secondary tabular-nums">
                        {role.memmberCount ?? 0}
                      </td>
                      <td className="px-2 py-2 text-center">
                        <button
                          type="button"
                          style={
                            isSelected ? LIST_BUTTON_STYLES.success : LIST_BUTTON_STYLES.blueGray
                          }
                          className="
                            inline-flex h-[28.8px] min-w-24 items-center justify-center gap-1 rounded-md
                            px-2.5 text-xs font-medium whitespace-nowrap
                            transition hover:brightness-90
                            focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40
                            disabled:cursor-not-allowed disabled:opacity-50
                          "
                          onClick={() => onSelectRole(role)}
                          disabled={saving}
                          aria-pressed={isSelected}
                        >
                          {isSelected && <Check size={13} aria-hidden="true" />}
                          {isSelected ? 'Đang chọn' : 'Chọn'}
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={3} className="px-4 py-10 text-center text-sm text-text-muted">
                    {roles.length === 0 ? 'Chưa có nhóm.' : 'Không tìm thấy nhóm phù hợp.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </aside>
  );
}
