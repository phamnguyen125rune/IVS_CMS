
import { Search, X, ChevronDown, Check } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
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

  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);
  const roleDropdownRef = useRef<HTMLDivElement>(null);

  const selectedRole = roles.find(
    (role) => String(role.roleId) === roleFilter
  );

  const selectedRoleLabel =
    roleFilter === 'ALL'
      ? 'Tất cả vai trò'
      : selectedRole
        ? getRoleLabel(selectedRole)
        : 'Tất cả vai trò';

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        roleDropdownRef.current &&
        !roleDropdownRef.current.contains(event.target as Node)
      ) {
        setRoleDropdownOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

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
              className={`min-h-10 rounded-lg border px-3 py-2 text-sm font-semibold transition-all sm:px-4 ${
                active
                  ? 'shadow-sm'
                  : 'hover:bg-[color-mix(in_srgb,var(--primary)_10%,var(--surface))] hover:border-[var(--primary)]'
              }`}
              style={{
                background: active
                  ? 'var(--primary)'
                  : 'var(--surface)',
                color: active
                  ? 'var(--primary-foreground)'
                  : 'var(--text-secondary)',
                borderColor: active ? 'var(--primary)' : 'var(--border)',
                boxShadow: active
                  ? '0 2px 6px color-mix(in srgb, var(--primary) 20%, transparent)'
                  : undefined,
              }}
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
            <div
              ref={roleDropdownRef}
              className="relative h-10 min-w-0 flex-1 sm:w-52 sm:flex-none"
            >
              <button
                type="button"
                onClick={() => setRoleDropdownOpen((prev) => !prev)}
                aria-label="Lọc theo vai trò"
                aria-expanded={roleDropdownOpen}
                className="flex h-10 w-full items-center justify-between gap-2 rounded-lg border px-3 text-sm outline-none transition-colors"
                style={{
                  borderColor: roleDropdownOpen ? 'var(--primary)' : 'var(--border)',
                  background: 'var(--surface)',
                  color: 'var(--text-secondary)',
                }}
              >
                <span className="truncate">{selectedRoleLabel}</span>
                <ChevronDown
                  size={16}
                  className={`shrink-0 transition-transform ${roleDropdownOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {roleDropdownOpen && (
                <div
                  role="listbox"
                  className="absolute right-0 top-full z-50 mt-2 max-h-64 w-full min-w-48 overflow-y-auto rounded-lg border p-1 shadow-xl"
                  style={{
                    borderColor: 'var(--border)',
                    background: 'var(--surface)',
                    color: 'var(--text)',
                  }}
                >
                  {[
                    { value: 'ALL', label: 'Tất cả vai trò' },
                    ...roles.map((role) => ({
                      value: String(role.roleId),
                      label: getRoleLabel(role),
                    })),
                  ].map((option) => {
                    const selected = roleFilter === option.value;

                    return (
                      <button
                        key={option.value}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          onRoleFilterChange(option.value);
                          setRoleDropdownOpen(false);
                        }}
                        className="flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-[color-mix(in_srgb,var(--primary)_12%,var(--surface))]"
                        style={{
                          background: selected
                            ? 'color-mix(in srgb, var(--primary) 12%, var(--surface))'
                            : undefined,
                          color: selected ? 'var(--primary)' : 'var(--text)',
                          fontWeight: selected ? 600 : 400,
                        }}
                      >
                        <span className="truncate">{option.label}</span>
                        {selected && (
                          <Check
                            size={15}
                            style={{ color: 'var(--primary)' }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </form>
    </>
  );
}