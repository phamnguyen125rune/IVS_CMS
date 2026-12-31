'use client';

import { FormEvent, useEffect, useRef } from 'react';
import { Search, X } from 'lucide-react';

import { LIST_BUTTON_STYLES } from '@/components/admin/list-management';
import Button from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { RolePermissions, RoleUser2 } from '@/types';

interface AddMemberModalProps {
  open: boolean;
  role: RolePermissions;
  roles: RolePermissions[];

  members: RoleUser2[];
  availableMembers: RoleUser2[];
  selectedNewMembers: RoleUser2[];

  searching: boolean;
  saving: boolean;
  error: string | null;

  searchKeyword: string;
  onSearchKeywordChange: (value: string) => void;

  onClose: () => void;
  onSearch: (e: FormEvent) => void;

  onSelectMember: (user: RoleUser2) => void;
  onCancelMember: (user: RoleUser2) => void;

  onComplete: () => void;
}

export default function AddMemberModal({
  open,
  role,
  roles,
  members,
  availableMembers,
  selectedNewMembers,
  searching,
  saving,
  error,
  searchKeyword,
  onSearchKeywordChange,
  onClose,
  onSearch,
  onSelectMember,
  onCancelMember,
  onComplete,
}: AddMemberModalProps) {
  const selectedListRef = useRef<HTMLDivElement>(null);

  // Thành viên vừa chọn nằm đầu danh sách bên phải: cuộn lên đầu để người dùng thấy ngay
  useEffect(() => {
    if (selectedNewMembers.length > 0) {
      selectedListRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [selectedNewMembers.length]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      title="Thêm thành viên"
      description={
        <>
          Thêm thành viên vào nhóm:{' '}
          <strong className="font-semibold text-text">{role.roleName}</strong>
        </>
      }
      footer={
        <>
          <Button
            type="button"
            size="compact"
            onClick={onClose}
            style={LIST_BUTTON_STYLES.secondary}
            className="hover:brightness-90"
          >
            Hủy
          </Button>

          <Button
            type="button"
            size="compact"
            onClick={onComplete}
            disabled={saving || selectedNewMembers.length === 0}
            style={LIST_BUTTON_STYLES.primary}
            className="hover:brightness-90"
          >
            {saving ? 'Đang xử lý...' : 'Hoàn tất'}
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {/* CỘT TRÁI: TÌM KIẾM THÀNH VIÊN */}
        <section className="flex min-h-0 flex-col overflow-hidden rounded-lg border border-border bg-surface p-3">
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <h3 className="text-sm font-semibold text-text">Tìm kiếm thành viên</h3>
            <span className="text-xs text-text-muted">{availableMembers.length} kết quả</span>
          </div>

          <form className="flex items-center gap-2" onSubmit={onSearch}>
            <label htmlFor="add-member-search" className="relative block min-w-0 flex-1">
              <span className="sr-only">Tìm thành viên</span>
              <Search
                size={15}
                aria-hidden="true"
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted"
              />
              <input
                id="add-member-search"
                type="text"
                value={searchKeyword}
                onChange={(e) => onSearchKeywordChange(e.target.value)}
                placeholder="Nhập mã nhân viên, họ tên hoặc email..."
                className="
                  h-9 w-full rounded-lg border border-border bg-surface
                  pl-8 pr-2.5 text-sm text-text outline-none transition
                  placeholder:text-text-placeholder focus:border-primary focus:ring-2 focus:ring-primary/20
                "
              />
            </label>

            <Button
              type="submit"
              size="compact"
              disabled={searching}
              style={LIST_BUTTON_STYLES.primary}
              className="shrink-0 hover:brightness-90"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{searching ? 'Đang tìm...' : 'Tìm kiếm'}</span>
            </Button>
          </form>

          {error && (
            <div className="mt-2 rounded-md border border-error/40 bg-error-light/30 px-3 py-2 text-xs text-error">
              {error}
            </div>
          )}

          <div className="mt-2.5 h-80 overflow-y-auto rounded-md border border-border bg-surface">
            {searching ? (
              <div className="divide-y divide-border" aria-hidden="true">
                {Array.from({ length: 5 }, (_, index) => (
                  <div key={`avail-skeleton-${index}`} className="px-3 py-2.5">
                    <Skeleton inline className="h-3 w-20" />
                    <Skeleton inline className="mt-1.5 h-4 w-44" />
                    <Skeleton inline className="mt-1 h-3 w-36" />
                  </div>
                ))}
              </div>
            ) : availableMembers.length === 0 ? (
              <div className="flex h-full items-center justify-center px-4 py-8 text-center text-sm text-text-muted">
                Thành viên không tồn tại.
              </div>
            ) : (
              <div className="divide-y divide-border">
                {availableMembers.map((user) => (
                  <button
                    key={user.userId}
                    type="button"
                    onClick={() => onSelectMember(user)}
                    className="
                      block w-full px-3 py-2 text-left transition-colors
                      hover:bg-hover focus-visible:bg-hover focus-visible:outline-none
                      focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/30
                    "
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-sm font-medium text-text">
                        {user.fullName}
                      </span>
                      <span className="shrink-0 text-xs text-text-muted">
                        {user.employeeCode || '-'}
                      </span>
                    </div>

                    <div className="mt-0.5 truncate text-xs text-text-secondary">{user.email}</div>

                    <div className="mt-0.5 text-xs text-text-muted">
                      Đang thuộc nhóm:{' '}
                      {roles.find((item) => item.roleId === user.roleId)?.roleName ??
                        'Không xác định'}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* CỘT PHẢI: THÀNH VIÊN TRONG NHÓM */}
        <section className="flex min-h-0 flex-col overflow-hidden rounded-lg border border-border bg-surface p-3">
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <h3 className="text-sm font-semibold text-text">Thành viên trong nhóm</h3>
            <span className="text-xs text-text-muted">
              {members.length} hiện có
              {selectedNewMembers.length > 0 && (
                <span className="text-success"> · +{selectedNewMembers.length} chờ thêm</span>
              )}
            </span>
          </div>

          <div
            ref={selectedListRef}
            className="h-[364px] overflow-y-auto rounded-md border border-border bg-surface"
          >
            {members.length === 0 && selectedNewMembers.length === 0 ? (
              <div className="flex h-full items-center justify-center px-4 py-8 text-center text-sm text-text-muted">
                Chưa có thành viên.
              </div>
            ) : (
              <>
                {selectedNewMembers.length > 0 && (
                  <div>
                    <div className="sticky top-0 z-10 border-b border-border bg-surface-secondary px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-success">
                      Vừa thêm ({selectedNewMembers.length})
                    </div>

                    <div className="divide-y divide-border">
                      {selectedNewMembers.map((user) => (
                        <div
                          key={`new-${user.userId}`}
                          className="flex items-start justify-between gap-2 bg-success-light/20 px-3 py-2"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline gap-2">
                              <span className="truncate text-sm font-medium text-text">
                                {user.fullName}
                              </span>
                              <span className="shrink-0 text-xs text-text-muted">
                                {user.employeeCode || '-'}
                              </span>
                            </div>

                            <div className="mt-0.5 truncate text-xs text-text-secondary">
                              {user.email}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => onCancelMember(user)}
                            aria-label={`Bỏ ${user.fullName} khỏi danh sách thêm`}
                            title="Bỏ chọn"
                            className="
                              inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md
                              border border-border bg-surface text-text-secondary
                              transition-colors hover:bg-hover hover:text-error
                              focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30
                            "
                          >
                            <X size={14} aria-hidden="true" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {members.length > 0 && (
                  <div>
                    <div className="sticky top-0 z-10 border-b border-border bg-surface-secondary px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-text-muted">
                      Đã có trong nhóm ({members.length})
                    </div>

                    <div className="divide-y divide-border">
                      {members.map((user) => (
                        <div key={`existing-${user.userId}`} className="px-3 py-2">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="truncate text-sm font-medium text-text">
                              {user.fullName}
                            </span>
                            <span className="shrink-0 text-xs text-text-muted">
                              {user.employeeCode || '-'}
                            </span>
                          </div>
                          <div className="mt-0.5 truncate text-xs text-text-secondary">
                            {user.email}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </div>
    </Modal>
  );
}
