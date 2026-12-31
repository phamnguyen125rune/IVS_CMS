'use client';

import { useState } from 'react';
import Link from 'next/link';
import { KeyRound, Lock, RotateCcw, Unlock } from 'lucide-react';
import { ConfirmDialog, useToast } from '@/components/ui';
import { useAdminPageHeader } from '@/components/layout/admin/AdminPageHeaderContext';
import { LIST_BUTTON_STYLES } from '@/components/admin/list-management/button-colors';
import {
  ListActionBar,
  ListDataGrid,
  ListPage,
  ListPagination,
  ListSearchFilters,
  ListTabs,
  type ListExtraAction,
  type ListDataGridColumn,
  type ListSearchField,
} from '@/components/admin/list-management';
import UserDetailModal from './components/UserDetailModal';
import UserFormModal from './components/UserFormModal';
import {
  type UserBulkAction,
  type UserListFilters,
  type UserTab,
  useUsers,
} from './hooks/useUsers';
import { getRoleLabel, isCustomer } from './utils/user.utils';
import type { UserResponse } from '@/types/user.type';

export default function Users() {
  const user = useUsers();
  const toast = useToast();
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [bulkAction, setBulkAction] = useState<UserBulkAction | null>(null);
  const [searchCollapsed, setSearchCollapsed] = useState(true);
  const visibleUserIds = new Set(user.paginatedUsers.map((item) => item.userId));
  const validSelectedIds = selectedUserIds.filter((id) => visibleUserIds.has(id));
  const selectedUsers = user.paginatedUsers.filter((item) =>
    validSelectedIds.includes(item.userId)
  );
  const bulkConfirm = bulkAction ? getBulkConfirmContent(bulkAction, selectedUsers.length) : null;
  useAdminPageHeader({
    title: 'Quản lý Tài khoản',
    description: `Danh sách ${getResultLabel(user.activeTab)}`,
  });
  const userColumns: ListDataGridColumn<UserResponse>[] = [
    {
      key: 'index',
      header: 'STT',
      align: 'center',
      className: 'w-16',
      render: (_item, index) => (
        <span className="font-medium" style={{ color: 'var(--text-secondary)' }}>
          {index + 1}
        </span>
      ),
    },
    {
      key: 'fullName',
      header: 'Họ tên',
      align: 'left',
      className: 'min-w-[180px]',
      render: (item) => (
        <span
          className="block truncate font-medium"
          title={item.fullName}
          style={{ color: 'var(--text)' }}
        >
          {item.fullName}
        </span>
      ),
    },
    {
      key: 'email',
      header: 'Mail',
      align: 'left',
      className: 'min-w-[180px]',
      render: (item) => (
        <span
          className="block truncate"
          title={item.email}
          style={{ color: 'var(--text-secondary)' }}
        >
          {item.email}
        </span>
      ),
    },
    {
      key: 'employeeCode',
      header: 'Mã tài khoản',
      align: 'left',
      className: 'min-w-[80px]',
      nowrap: true,
      render: (item) => item.employeeCode || '-',
    },
    {
      key: 'role',
      header: 'Vai trò',
      align: 'left',
      className: 'min-w-[105px]',
      nowrap: true,
      render: (item) => getRoleLabel(item.role),
    },
    {
      key: 'phoneNumber',
      header: 'SĐT',
      align: 'left',
      className: 'min-w-[120px]',
      nowrap: true,
      render: (item) => (
        <span style={{ color: 'var(--text-secondary)' }}>{item.phoneNumber || '-'}</span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      align: 'left',
      className: 'min-w-[105px]',
      nowrap: true,
      render: (item) => (user.showDeleted ? 'Đã xóa' : item.isActive ? 'Hoạt động' : 'Bị khóa'),
    },
  ];
  const extraActions: ListExtraAction[] =
    user.activeTab === 'deleted'
      ? [
          {
            key: 'restore',
            label: 'Khôi phục',
            icon: RotateCcw,
            onClick: () => requestBulkAction('restore'),
            variant: 'primary',
            style: LIST_BUTTON_STYLES.success,
          },
        ]
      : [
          {
            key: 'lock',
            label: 'Khóa',
            icon: Lock,
            onClick: () => requestBulkAction('lock'),
            variant: 'primary',
            style: LIST_BUTTON_STYLES.dangerLight,
          },
          {
            key: 'unlock',
            label: 'Mở khóa',
            icon: Unlock,
            onClick: () => requestBulkAction('unlock'),
            variant: 'primary',
            style: LIST_BUTTON_STYLES.success,
          },
          {
            key: 'reset-password',
            label: 'Đặt lại mật khẩu',
            icon: KeyRound,
            onClick: () => requestBulkAction('reset-password'),
            variant: 'primary',
            style: LIST_BUTTON_STYLES.warningLight,
          },
        ];
  const filterFields: ListSearchField[] = [
    { name: 'fullName', label: 'Họ và tên', type: 'text', placeholder: 'Nhập họ và tên' },
    {
      name: 'account',
      label: 'Tài khoản / Email',
      type: 'text',
      placeholder: 'Nhập tài khoản hoặc email',
    },
    {
      name: 'phoneNumber',
      label: 'Số điện thoại',
      type: 'text',
      placeholder: 'Nhập số điện thoại',
    },
    {
      name: 'employeeCode',
      label: 'Mã tài khoản / nhân viên',
      type: 'text',
      placeholder: 'Nhập mã',
    },
    {
      name: 'gender',
      label: 'Giới tính',
      type: 'select',
      options: [
        { value: 'ALL', label: 'Tất cả giới tính' },
        { value: 'MALE', label: 'Nam' },
        { value: 'FEMALE', label: 'Nữ' },
        { value: 'OTHERS', label: 'Khác' },
      ],
    },
    ...(user.activeTab === 'deleted'
      ? []
      : [
          {
            name: 'status',
            label: 'Trạng thái',
            type: 'select' as const,
            options: [
              { value: 'ALL', label: 'Tất cả trạng thái' },
              { value: 'ACTIVE', label: 'Hoạt động' },
              { value: 'LOCKED', label: 'Bị khóa' },
            ],
          },
        ]),
    ...(user.activeTab === 'customers'
      ? []
      : [
          {
            name: 'role',
            label: 'Vai trò',
            type: 'select' as const,
            options: [
              { value: 'ALL', label: 'Tất cả vai trò' },
              ...user.roleOptions.map((role) => ({
                value: String(role.roleId),
                label: getRoleLabel(role),
              })),
            ],
          },
        ]),
  ];

  function clearSelection() {
    setSelectedUserIds([]);
  }

  function updateFilter(name: string, value: string) {
    user.updateFilter(name as keyof UserListFilters, value);
  }

  function changeTab(tab: string) {
    clearSelection();
    user.selectTab(tab as UserTab);
  }

  function togglePageSelection(checked: boolean) {
    const pageIds = user.paginatedUsers.map((item) => item.userId);
    setSelectedUserIds(checked ? pageIds : []);
  }

  function requestBulkDelete() {
    if (user.saving) {
      toast.error('Đang xử lý thao tác khác. Vui lòng đợi hoàn tất.');
      return;
    }
    if (selectedUsers.length === 0) {
      toast.error('Vui lòng chọn ít nhất một tài khoản trong danh sách hiện tại.');
      return;
    }
    if (selectedUsers.length > 100) {
      toast.error('Chỉ được thao tác tối đa 100 tài khoản mỗi lần.');
      return;
    }
    if (selectedUsers.some((item) => user.isSecurityActionDisabled(item))) {
      toast.error(
        'Không thể xóa tài khoản của bạn, tài khoản hệ thống hoặc quản trị viên hệ thống.'
      );
      return;
    }
    setBulkDeleteOpen(true);
  }

  async function confirmBulkDelete() {
    const targetIds = selectedUsers.map((item) => item.userId);
    const ok = await user.deleteSelectedUsers(targetIds, user.activeTab === 'deleted');
    setBulkDeleteOpen(false);
    if (ok) {
      if (user.detailUser && targetIds.includes(user.detailUser.userId)) {
        user.closeDetail();
      }
      clearSelection();
    }
  }

  async function confirmBulkAction() {
    if (!bulkAction) return;

    const targetIds = [...validSelectedIds];
    const ok = await user.executeBulkAction(targetIds, bulkAction);
    setBulkAction(null);
    if (ok) {
      if (user.detailUser && targetIds.includes(user.detailUser.userId)) {
        user.closeDetail();
      }
      clearSelection();
    }
  }

  function requestDetailAction(
    target: UserResponse,
    action: 'lock' | 'unlock' | 'reset-password' | 'delete'
  ) {
    if (user.saving) {
      toast.error('Đang xử lý thao tác khác. Vui lòng đợi hoàn tất.');
      return;
    }

    if (user.isSecurityActionDisabled(target)) {
      toast.error(
        'Không thể thực hiện thao tác với tài khoản của bạn hoặc quản trị viên hệ thống.'
      );
      return;
    }

    setSelectedUserIds([target.userId]);
    if (action === 'delete') {
      setBulkDeleteOpen(true);
      return;
    }
    setBulkAction(action);
  }

  function requestBulkAction(action: UserBulkAction) {
    if (user.saving) {
      toast.error('Đang xử lý thao tác khác. Vui lòng đợi hoàn tất.');
      return;
    }

    if (selectedUsers.length === 0) {
      toast.error('Vui lòng chọn ít nhất một tài khoản trong danh sách hiện tại.');
      return;
    }

    if (selectedUsers.length > 100) {
      toast.error('Chỉ được thao tác tối đa 100 tài khoản mỗi lần.');
      return;
    }

    if (action !== 'restore' && selectedUsers.some((item) => user.isSecurityActionDisabled(item))) {
      toast.error(
        'Không thể thực hiện thao tác với tài khoản của bạn, tài khoản hệ thống hoặc quản trị viên hệ thống.'
      );
      return;
    }

    if (action === 'lock' && selectedUsers.some((item) => !item.isActive)) {
      toast.error(
        selectedUsers.some((item) => item.isActive)
          ? 'Để khóa, chỉ chọn các tài khoản đang hoạt động.'
          : 'Tất cả tài khoản đã chọn hiện đang bị khóa.'
      );
      return;
    }

    if (action === 'unlock' && selectedUsers.some((item) => item.isActive)) {
      toast.error(
        selectedUsers.some((item) => !item.isActive)
          ? 'Để mở khóa, chỉ chọn các tài khoản đang bị khóa.'
          : 'Tất cả tài khoản đã chọn hiện đang hoạt động.'
      );
      return;
    }

    setBulkAction(action);
  }

  return (
    <ListPage>
      <div className="flex w-full justify-end">
        <ListActionBar
          selectedCount={validSelectedIds.length}
          busy={user.saving}
          onCreate={user.openCreateModal}
          onView={() => user.openDetail(selectedUsers[0])}
          onEdit={() => user.openEditModal(selectedUsers[0])}
          onDelete={requestBulkDelete}
          canCreate
          canView={selectedUsers.length === 1 && user.activeTab !== 'deleted'}
          canEdit={selectedUsers.length === 1 && user.activeTab !== 'deleted'}
          canDelete={
            selectedUsers.length > 0 &&
            selectedUsers.every((item) => !user.isSecurityActionDisabled(item))
          }
          extraActions={extraActions}
        />
      </div>

      {user.error && (
        <div
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md border px-4 py-3 text-sm"
          style={{
            borderColor: 'var(--error-light)',
            background: 'var(--error-light)',
            color: 'var(--error)',
          }}
        >
          <span>{user.error}</span>

          {user.error && isAuthError(user.error) && (
            <Link
              href="/vi/login"
              className="rounded-md px-[10.8px] py-[5.4px] text-[10.8px] font-semibold transition-colors"
              style={{
                background: 'var(--error)',
                color: 'var(--primary-foreground)',
              }}
            >
              Đăng nhập lại
            </Link>
          )}
        </div>
      )}

      <ListSearchFilters
        fields={filterFields}
        values={user.filterValues}
        tabs={
          <ListTabs
            label="Loại tài khoản"
            activeTab={user.activeTab}
            onChange={changeTab}
            tabs={[
              {
                key: 'users',
                label: 'Nhân viên',
                count: user.users.filter((item) => !isCustomer(item)).length,
              },
              {
                key: 'customers',
                label: 'Khách hàng',
                count: user.users.filter(isCustomer).length,
              },
              { key: 'deleted', label: 'Đã xóa', count: user.deletedUsers.length },
            ]}
          />
        }
        onChange={updateFilter}
        onSearch={() => {
          clearSelection();
          user.submitSearch();
        }}
        onReset={() => {
          clearSelection();
          user.resetFilters();
        }}
        collapsed={searchCollapsed}
        onToggleCollapsed={() => setSearchCollapsed((collapsed) => !collapsed)}
        compactFieldName="fullName"
        compactPlaceholder="Tìm kiếm theo tên"
      />

      <ListDataGrid
        rows={user.paginatedUsers}
        columns={userColumns}
        rowKey={(item) => item.userId}
        loading={user.loading}
        emptyText={
          user.showDeleted
            ? 'Chưa có tài khoản nào trong danh sách đã xóa.'
            : user.activeTab === 'customers'
              ? 'Chưa tìm thấy khách hàng nào.'
              : 'Chưa tìm thấy nhân viên nào.'
        }
        startIndex={(user.currentPage - 1) * user.rowsPerPage}
        selectedRowKeys={validSelectedIds}
        onToggleRow={(userId) => {
          const id = Number(userId);
          setSelectedUserIds((current) => {
            const active = current.filter((item) => visibleUserIds.has(item));
            return active.includes(id) ? active.filter((item) => item !== id) : [...active, id];
          });
        }}
        onTogglePage={togglePageSelection}
      />

      <ListPagination
        totalItems={user.filteredUsers.length}
        page={user.currentPage}
        pageSize={user.rowsPerPage}
        totalPages={user.totalPages}
        onPageSizeChange={(value) => {
          clearSelection();
          user.setRowsPerPage(value);
          user.setCurrentPage(1);
        }}
        onPageChange={(page) => {
          clearSelection();
          user.setCurrentPage(page);
        }}
      />

      {user.formOpen && (
        <UserFormModal
          form={user.form}
          editingUser={user.editingUser}
          defaultRole={user.roles.find((role) => role.roleId === 0) ?? null}
          saving={user.saving}
          onChange={user.updateForm}
          onClose={() => user.setFormOpen(false)}
          onSubmit={async (event) => {
            const created = await user.submitUser(event);
            if (created) {
              clearSelection();
            }
          }}
        />
      )}

      {user.detailOpen && (
        <UserDetailModal
          user={user.detailUser}
          userDirectory={[...user.users, ...user.deletedUsers]}
          loading={user.detailLoading}
          isDeleted={user.activeTab === 'deleted'}
          busy={user.saving}
          onClose={user.closeDetail}
          onEdit={(target) => {
            user.closeDetail();
            user.openEditModal(target);
          }}
          onToggleLock={(target) =>
            requestDetailAction(target, target.isActive ? 'lock' : 'unlock')
          }
          onResetPassword={(target) => requestDetailAction(target, 'reset-password')}
          onDelete={(target) => requestDetailAction(target, 'delete')}
        />
      )}

      {bulkAction && bulkConfirm && (
        <ConfirmDialog
          open
          onClose={() => setBulkAction(null)}
          onConfirm={confirmBulkAction}
          title={bulkConfirm.title}
          message={bulkConfirm.message}
          confirmText={bulkConfirm.confirmText}
          cancelText="Hủy"
          danger={bulkAction === 'lock'}
          loading={user.saving}
          buttonSize="compact"
          cancelButtonStyle={LIST_BUTTON_STYLES.secondary}
          confirmButtonStyle={bulkConfirm.confirmButtonStyle}
        />
      )}
      {bulkDeleteOpen && (
        <ConfirmDialog
          open
          onClose={() => setBulkDeleteOpen(false)}
          onConfirm={confirmBulkDelete}
          title={user.activeTab === 'deleted' ? 'Xóa vĩnh viễn tài khoản' : 'Xóa tài khoản'}
          message={
            user.activeTab === 'deleted'
              ? `Xóa vĩnh viễn ${selectedUsers.length} tài khoản đã chọn? Thao tác này không thể khôi phục.`
              : `Chuyển ${selectedUsers.length} tài khoản đã chọn vào danh sách đã xóa?`
          }
          confirmText="Xác nhận xóa"
          cancelText="Hủy"
          danger
          loading={user.saving}
          buttonSize="compact"
          cancelButtonStyle={LIST_BUTTON_STYLES.secondary}
          confirmButtonStyle={LIST_BUTTON_STYLES.danger}
        />
      )}
    </ListPage>
  );
}

function getBulkConfirmContent(action: UserBulkAction, count: number) {
  if (action === 'lock') {
    return {
      title: 'Khóa tài khoản đã chọn',
      message: `Khóa ${count} tài khoản đã chọn? Các tài khoản này sẽ không thể đăng nhập cho đến khi được mở khóa.`,
      confirmText: 'Khóa tài khoản',
      confirmButtonStyle: LIST_BUTTON_STYLES.dangerLight,
    };
  }

  if (action === 'unlock') {
    return {
      title: 'Mở khóa tài khoản đã chọn',
      message: `Mở khóa ${count} tài khoản đã chọn để cho phép đăng nhập trở lại?`,
      confirmText: 'Mở khóa',
      confirmButtonStyle: LIST_BUTTON_STYLES.success,
    };
  }

  if (action === 'reset-password') {
    return {
      title: 'Đặt lại mật khẩu',
      message: `Đặt lại mật khẩu của ${count} tài khoản đã chọn về mặc định?`,
      confirmText: 'Đặt lại mật khẩu',
      confirmButtonStyle: LIST_BUTTON_STYLES.warningLight,
    };
  }

  return {
    title: 'Khôi phục tài khoản đã chọn',
    message: `Khôi phục ${count} tài khoản đã chọn về danh sách nhân viên?`,
    confirmText: 'Khôi phục',
    confirmButtonStyle: LIST_BUTTON_STYLES.success,
  };
}

function getResultLabel(tab: UserTab) {
  if (tab === 'customers') return 'khách hàng';
  if (tab === 'deleted') return 'tài khoản đã xóa';
  return 'nhân viên';
}

function isAuthError(message: string) {
  const normalized = message.toLowerCase();

  return (
    normalized.includes('token') || normalized.includes('đăng nhập') || normalized.includes('jwt')
  );
}
