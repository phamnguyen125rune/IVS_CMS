import { Search, X } from 'lucide-react';
import { FormEvent } from 'react';
import { UserRoleOption } from '@/types/user.type';
import { UserTab } from '../hooks/useUsers';
import { getRoleLabel } from '../utils/user.utils';

interface UserToolbarProps {
  activeTab: UserTab;
  deletedCount: number;
  searchInput: string;
  searchKeyword: string;
  roleFilter: string;
  roles: UserRoleOption[];
  onTabChange: (tab: UserTab) => void;
  onSearchInputChange: (value: string) => void;
  onSearchSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClearSearch: () => void;
  onRoleFilterChange: (value: string) => void;
}

export default function UserToolbar({
  activeTab,
  deletedCount,
  searchInput,
  searchKeyword,
  roleFilter,
  roles,
  onTabChange,
  onSearchInputChange,
  onSearchSubmit,
  onClearSearch,
  onRoleFilterChange,
}: UserToolbarProps) {
  const tabs: { key: UserTab; label: string }[] = [
    { key: 'users', label: 'Người dùng' },
    { key: 'customers', label: 'Khách hàng' },
    { key: 'deleted', label: `Đã xóa (${deletedCount})` },
  ];

  return (
    <>
      <div
        role="tablist"
        aria-label="Loại tài khoản"
        className="mb-4 grid w-full grid-cols-3 gap-1 rounded-xl p-1 sm:inline-grid sm:w-auto sm:grid-cols-[repeat(3,minmax(9rem,1fr))]"
        style={{ background: 'var(--surface-secondary)' }}
      >
        {tabs.map((tab) => {
          const active = tab.key === activeTab;

          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onTabChange(tab.key)}
              className={`min-h-10 rounded-lg px-3 py-2 text-sm font-semibold transition-colors sm:px-4 ${
                active
                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/20'
                  : 'hover:bg-slate-100'
              }`}
              style={active ? undefined : { color: 'var(--text-secondary)' }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <form
        onSubmit={onSearchSubmit}
        className="mb-5 flex flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-center sm:p-4"
        style={{
          borderColor: 'var(--border)',
          background: 'var(--surface)',
        }}
      >
        <div className="relative min-w-0 flex-1">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2"
            style={{ color: 'var(--text-placeholder)' }}
          />

          <input
            value={searchInput}
            onChange={(event) => onSearchInputChange(event.target.value)}
            placeholder="Tên, email, mã nhân viên, số điện thoại..."
            className="h-10 w-full rounded-lg border bg-transparent py-2 pl-9 pr-10 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            style={{
              borderColor: 'var(--border)',
              color: 'var(--text)',
            }}
          />

          {(searchInput || searchKeyword) && (
            <button
              type="button"
              onClick={onClearSearch}
              className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full transition hover:bg-slate-100 hover:text-slate-700"
              style={{ color: 'var(--text-muted)' }}
              title="Xóa tìm kiếm"
              aria-label="Xóa tìm kiếm"
            >
              <X size={15} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="submit"
            className="flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors"
            style={{
              background: 'var(--dark-background)',
              color: 'var(--dark-text)',
            }}
          >
            <Search size={15} />
            Tìm
          </button>

          {activeTab !== 'customers' && (
            <select
              value={roleFilter}
              onChange={(event) => onRoleFilterChange(event.target.value)}
              aria-label="Lọc theo vai trò"
              title="Lọc theo vai trò"
              className="h-10 min-w-0 flex-1 shrink-0 rounded-lg border px-3 text-sm outline-none sm:w-52 sm:flex-none"
              style={{
                borderColor: 'var(--border)',
                background: 'var(--surface)',
                color: 'var(--text-secondary)',
              }}
            >
              <option value="ALL">Tất cả vai trò</option>

              {roles.map((role) => (
                <option key={role.roleId} value={role.roleId}>
                  {getRoleLabel(role)}
                </option>
              ))}
            </select>
          )}
        </div>
      </form>
    </>
  );
}
