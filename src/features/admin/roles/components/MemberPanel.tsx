'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import { RotateCcw, Save, Search, Undo2, UserMinus, UserPlus, X } from 'lucide-react';

import {
  LIST_BUTTON_STYLES,
  ListActionBar,
  ListDataGrid,
  ListPagination,
  type ListDataGridColumn,
  type ListExtraAction,
} from '@/components/admin/list-management';
import { useToast } from '@/components/ui';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { RolePermissions, RoleUser2 } from '@/types';

interface MemberPanelProps {
  role: RolePermissions;
  members: RoleUser2[];
  addedMembers: RoleUser2[];
  removedUserIds: number[];
  currentUserId: number | null;
  loading: boolean;
  saving: boolean;
  hasChanged: boolean;
  onAddMember: () => void;
  onSave: () => void;
  onReset: () => void;
  onRemoveMembers: (userIds: number[]) => void;
  onKeepMembers: (userIds: number[]) => void;
}

export default function MemberPanel({
  role,
  members,
  addedMembers,
  removedUserIds,
  currentUserId,
  loading,
  saving,
  hasChanged,
  onAddMember,
  onSave,
  onReset,
  onRemoveMembers,
  onKeepMembers,
}: MemberPanelProps) {
  const toast = useToast();
  const [nameInput, setNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [appliedName, setAppliedName] = useState('');
  const [appliedEmail, setAppliedEmail] = useState('');
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const addedIdSet = useMemo(
    () => new Set(addedMembers.map((member) => member.userId)),
    [addedMembers]
  );
  const removedIdSet = useMemo(() => new Set(removedUserIds), [removedUserIds]);

  const showActions = role.roleId !== 0 && role.roleName !== 'Customer';

  useEffect(() => {
    setSelectedIds([]);
    setPage(1);
    setNameInput('');
    setEmailInput('');
    setAppliedName('');
    setAppliedEmail('');
  }, [role.roleId]);

  const filteredMembers = useMemo(() => {
    const nameKeyword = appliedName.trim().toLowerCase();
    const emailKeyword = appliedEmail.trim().toLowerCase();

    if (!nameKeyword && !emailKeyword) {
      return members;
    }

    return members.filter((member) => {
      const matchesName =
        !nameKeyword || (member.fullName ?? '').toLowerCase().includes(nameKeyword);
      const matchesEmail =
        !emailKeyword || (member.email ?? '').toLowerCase().includes(emailKeyword);
      return matchesName && matchesEmail;
    });
  }, [members, appliedName, appliedEmail]);

  const totalPages = Math.max(1, Math.ceil(filteredMembers.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * pageSize;

  const pagedMembers = useMemo(
    () => filteredMembers.slice(startIndex, startIndex + pageSize),
    [filteredMembers, startIndex, pageSize]
  );

  const visibleIds = useMemo(() => new Set(pagedMembers.map((m) => m.userId)), [pagedMembers]);
  const validSelectedIds = useMemo(
    () => selectedIds.filter((id) => visibleIds.has(id)),
    [selectedIds, visibleIds]
  );

  const pendingAddCount = addedMembers.length;
  const pendingRemoveCount = removedUserIds.length;

  const handleSearch = (event?: FormEvent) => {
    event?.preventDefault();
    setAppliedName(nameInput);
    setAppliedEmail(emailInput);
    setSelectedIds([]);
    setPage(1);
  };

  const handleResetFilters = () => {
    setNameInput('');
    setEmailInput('');
    setAppliedName('');
    setAppliedEmail('');
    setSelectedIds([]);
    setPage(1);
  };

  const handleMarkRemoveSelected = () => {
    if (!showActions) {
      toast.warning('Không thể thay đổi thành viên của nhóm này.');
      return;
    }
    if (validSelectedIds.length === 0) {
      toast.warning('Vui lòng chọn ít nhất 1 thành viên để bỏ khỏi nhóm.');
      return;
    }
    onRemoveMembers(validSelectedIds);
    setSelectedIds([]);
  };

  const handleKeepSelected = () => {
    if (!showActions) {
      toast.warning('Không thể thay đổi thành viên của nhóm này.');
      return;
    }
    if (validSelectedIds.length === 0) {
      toast.warning('Vui lòng chọn thành viên đang chờ bỏ để giữ lại.');
      return;
    }
    onKeepMembers(validSelectedIds);
    setSelectedIds([]);
  };

  const handleToggleRow = (rowKey: string | number) => {
    const id = Number(rowKey);
    setSelectedIds((current) => {
      const active = current.filter((item) => visibleIds.has(item));
      return active.includes(id) ? active.filter((item) => item !== id) : [...active, id];
    });
  };

  const handleTogglePage = (checked: boolean) => {
    setSelectedIds(checked ? pagedMembers.map((member) => member.userId) : []);
  };

  const extraActions: ListExtraAction[] = showActions
    ? [
        {
          key: 'add-member',
          label: 'Thêm thành viên',
          icon: UserPlus,
          variant: 'primary',
          onClick: onAddMember,
          style: LIST_BUTTON_STYLES.primary,
        },
        {
          key: 'mark-remove',
          label: 'Bỏ khỏi nhóm',
          icon: UserMinus,
          variant: 'primary',
          onClick: handleMarkRemoveSelected,
          style: LIST_BUTTON_STYLES.danger,
        },
        {
          key: 'keep-member',
          label: 'Giữ lại',
          icon: Undo2,
          variant: 'primary',
          onClick: handleKeepSelected,
          style: LIST_BUTTON_STYLES.info,
        },
        {
          key: 'reset-members',
          label: 'Hoàn tác',
          icon: RotateCcw,
          variant: 'primary',
          onClick: () => {
            setSelectedIds([]);
            onReset();
          },
          disabled: !hasChanged || saving,
          disabledReason: 'Chưa có thay đổi nào để hoàn tác.',
          style: LIST_BUTTON_STYLES.warning,
        },
        {
          key: 'save-members',
          label: saving ? 'Đang lưu...' : 'Lưu thay đổi',
          icon: Save,
          variant: 'primary',
          onClick: () => {
            setSelectedIds([]);
            onSave();
          },
          disabled: !hasChanged || saving,
          disabledReason: 'Chưa có thay đổi nào để lưu.',
          style: LIST_BUTTON_STYLES.success,
        },
      ]
    : [];

  const columns: ListDataGridColumn<RoleUser2>[] = [
    {
      key: 'index',
      header: 'STT',
      align: 'center',
      render: (_row, index) => startIndex + index + 1,
    },
    {
      key: 'employeeCode',
      header: 'Mã NV',
      className: 'w-28',
      align: 'center',
      nowrap: true,
      render: (user) => {
        const isRemoved = removedIdSet.has(user.userId);
        return (
          <span className={isRemoved ? 'text-text-muted line-through' : 'text-text'}>
            {user.employeeCode || '-'}
          </span>
        );
      },
    },
    {
      key: 'fullName',
      header: 'Họ và tên',
      className: 'min-w-[180px]',
      align: 'left',
      render: (user) => {
        const isRemoved = removedIdSet.has(user.userId);
        return (
          <span
            className={`block truncate ${isRemoved ? 'text-text-muted line-through' : 'text-text'}`}
            title={user.fullName}
          >
            {user.fullName}
          </span>
        );
      },
    },
    {
      key: 'email',
      header: 'Email',
      className: 'min-w-[200px]',
      align: 'left',
      render: (user) => {
        const isRemoved = removedIdSet.has(user.userId);
        return (
          <span
            className={`block truncate ${
              isRemoved ? 'text-text-muted line-through' : 'text-text-secondary'
            }`}
            title={user.email}
          >
            {user.email}
          </span>
        );
      },
    },
    {
      key: 'status',
      header: 'Trạng thái',
      className: 'w-32',
      align: 'center',
      nowrap: true,
      render: (user) => {
        if (removedIdSet.has(user.userId)) {
          return <span className="text-sm font-medium text-error">Chờ bỏ</span>;
        }
        if (addedIdSet.has(user.userId)) {
          return <span className="text-sm font-medium text-success">Chờ thêm</span>;
        }
        if (user.userId === currentUserId) {
          return <span className="text-sm text-text-secondary">Bạn</span>;
        }
        return <span className="text-sm text-text-muted">Trong nhóm</span>;
      },
    },
  ];

  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-border bg-surface">
      {/* HEADER */}
      <div className="shrink-0 border-b border-border px-3 py-2.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-text">
              Thành viên nhóm: <span className="text-text">{role.roleName}</span>
            </h2>
            <p className="mt-0.5 text-xs text-text-muted">
              Hiện có <strong className="font-semibold text-text">{members.length}</strong> thành
              viên
              {pendingAddCount > 0 && (
                <span>
                  {' '}
                  · Chờ thêm:{' '}
                  <strong className="font-semibold text-success">{pendingAddCount}</strong>
                </span>
              )}
              {pendingRemoveCount > 0 && (
                <span>
                  {' '}
                  · Chờ bỏ:{' '}
                  <strong className="font-semibold text-error">{pendingRemoveCount}</strong>
                </span>
              )}
            </p>
          </div>

          {!showActions && (
            <span className="text-xs text-text-muted">
              Nhóm này không hỗ trợ chỉnh sửa thành viên.
            </span>
          )}
        </div>
      </div>

      {/* ACTION BAR ĐẶT CHUNG TRONG PANEL */}
      {showActions && (
        <div className="shrink-0 border-b border-border bg-surface-secondary/50 px-3 py-2">
          <ListActionBar
            selectedCount={validSelectedIds.length}
            busy={saving}
            extraActions={extraActions}
          />
        </div>
      )}

      {/* SEARCH 2 TRƯỜNG (TÊN & EMAIL) - KHÔNG THU GỌN */}
      <form
        onSubmit={handleSearch}
        aria-label="Tìm kiếm thành viên trong nhóm"
        className="shrink-0 border-b border-border px-3 py-2.5"
      >
        <div className="flex flex-col gap-2 md:flex-row md:items-end">
          <div className="grid min-w-0 flex-1 grid-cols-1 gap-2 sm:grid-cols-2">
            <Input
              label="Tên"
              value={nameInput}
              placeholder="Tìm theo họ tên..."
              onChange={(event) => setNameInput(event.target.value)}
            />
            <Input
              label="Email"
              value={emailInput}
              placeholder="Tìm theo email..."
              onChange={(event) => setEmailInput(event.target.value)}
            />
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="submit"
              size="compact"
              className="hover:brightness-90"
              style={LIST_BUTTON_STYLES.primary}
            >
              <Search className="h-3.5 w-3.5" />
              <span>Tìm kiếm</span>
            </Button>

            <Button
              type="button"
              size="compact"
              onClick={handleResetFilters}
              aria-label="Xóa lọc"
              title="Xóa lọc"
              style={LIST_BUTTON_STYLES.secondary}
            >
              <X className="h-3.5 w-3.5" />
              <span>Xóa lọc</span>
            </Button>
          </div>
        </div>
      </form>

      {/* DATA GRID */}
      <div className="min-h-0 flex-1 overflow-auto p-3">
        <ListDataGrid
          rows={pagedMembers}
          columns={columns}
          rowKey={(user) => user.userId}
          loading={loading}
          emptyText="Không tìm thấy thành viên phù hợp."
          startIndex={startIndex}
          selectedRowKeys={showActions ? validSelectedIds : []}
          onToggleRow={showActions ? handleToggleRow : undefined}
          onTogglePage={showActions ? handleTogglePage : undefined}
          minWidth="640px"
          rowProps={(user) => {
            if (removedIdSet.has(user.userId)) {
              return { className: 'bg-error-light/25' };
            }
            if (addedIdSet.has(user.userId)) {
              return { className: 'bg-success-light/20' };
            }
            return {};
          }}
        />
      </div>

      {/* PAGINATION */}
      <div className="shrink-0 border-t border-border bg-surface-secondary/30 p-2">
        <ListPagination
          totalItems={filteredMembers.length}
          page={currentPage}
          pageSize={pageSize}
          totalPages={totalPages}
          onPageChange={(nextPage) => {
            setSelectedIds([]);
            setPage(nextPage);
          }}
          onPageSizeChange={(nextSize) => {
            setSelectedIds([]);
            setPageSize(nextSize);
            setPage(1);
          }}
        />
      </div>
    </section>
  );
}
