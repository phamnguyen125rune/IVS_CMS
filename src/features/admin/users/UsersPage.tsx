
'use client';

import { Plus } from 'lucide-react';
import Link from 'next/link';
import UserConfirmModal from './components/UserConfirmModal';
import UserDetailModal from './components/UserDetailModal';
import UserFormModal from './components/UserFormModal';
import UserTable from './components/UserTable';
import UserToolbar from './components/UserToolbar';
import { DEFAULT_USER_PASSWORD, UserConfirmAction, UserTab, useUsers } from './hooks/useUsers';

export default function Users() {
  const user = useUsers();
  const confirm = getConfirmContent(user.confirmAction);

  return (
    <div className="p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3 sm:mb-6">
        <div className="min-w-0">
          <h1 className="text-xl font-bold" style={{ color: 'var(--text)' }}>
            Quản lý Tài khoản
          </h1>

          <p className="mt-0.5 text-sm" style={{ color: 'var(--text-muted)' }}>
            {user.filteredUsers.length} {getResultLabel(user.activeTab)} được tìm thấy
          </p>
        </div>

        {user.activeTab === 'users' && (
          <button
            type="button"
            onClick={user.openCreateModal}
            className="flex min-h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-colors hover:bg-blue-700"
          >
            <Plus size={15} />
            Thêm Tài Khoàn
          </button>
        )}
      </div>

      {user.error && (
        <div
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm"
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
              className="rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors"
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

      <UserToolbar
        activeTab={user.activeTab}
        deletedCount={user.deletedUsers.length}
        searchInput={user.searchInput}
        searchKeyword={user.searchKeyword}
        roleFilter={user.roleFilter}
        roles={user.roleOptions}
        onTabChange={user.selectTab}
        onSearchInputChange={user.setSearchInput}
        onSearchSubmit={user.submitSearch}
        onClearSearch={user.clearSearch}
        onRoleFilterChange={(value) => {
          user.setRoleFilter(value);
          user.setCurrentPage(1);
        }}
      />

      <UserTable
        users={user.paginatedUsers}
        userDirectory={[...user.users, ...user.deletedUsers]}
        total={user.filteredUsers.length}
        loading={user.loading}
        showDeleted={user.showDeleted}
        rowsPerPage={user.rowsPerPage}
        currentPage={user.currentPage}
        totalPages={user.totalPages}
        onRowsPerPageChange={(value) => {
          user.setRowsPerPage(value);
          user.setCurrentPage(1);
        }}
        onPageChange={user.setCurrentPage}
        onDetail={user.openDetail}
        onEdit={user.openEditModal}
        onConfirm={user.setConfirmAction}
        isSecurityActionDisabled={user.isSecurityActionDisabled}
      />

      {user.formOpen && (
        <UserFormModal
          form={user.form}
          editingUser={user.editingUser}
          defaultRole={user.roles.find((role) => role.roleId === 0) ?? null}
          saving={user.saving}
          uploadingAvatar={user.uploadingAvatar}
          onChange={user.updateForm}
          onAvatarChange={user.uploadEditingAvatar}
          onClose={() => user.setFormOpen(false)}
          onSubmit={user.submitUser}
        />
      )}

      {user.detailOpen && (
        <UserDetailModal
          user={user.detailUser}
          userDirectory={[...user.users, ...user.deletedUsers]}
          loading={user.detailLoading}
          onClose={user.closeDetail}
        />
      )}

      {user.confirmAction && confirm && (
        <UserConfirmModal
          title={confirm.title}
          description={confirm.description}
          actionLabel={confirm.actionLabel}
          tone={confirm.tone}
          saving={user.saving}
          onClose={() => user.setConfirmAction(null)}
          onConfirm={user.executeConfirmAction}
        />
      )}
    </div>
  );
}

function getConfirmContent(action: UserConfirmAction | null) {
  if (!action) return null;

  const { user } = action;

  if (action.type === 'status') {
    return {
      title: user.isActive ? 'Khóa tài khoản' : 'Mở khóa tài khoản',
      description: user.isActive
        ? `Khóa đăng nhập của ${user.fullName}? Tài khoản vẫn còn trong danh sách và có thể mở khóa lại.`
        : `Mở khóa tài khoản ${user.fullName}?`,
      actionLabel: user.isActive ? 'Khóa' : 'Mở khóa',
      tone: user.isActive ? ('danger' as const) : ('success' as const),
    };
  }

  if (action.type === 'reset-password') {
    return {
      title: 'Reset mật khẩu',
      description: `Đưa mật khẩu của ${user.fullName} về mặc định ${DEFAULT_USER_PASSWORD}?`,
      actionLabel: 'Reset',
      tone: 'primary' as const,
    };
  }

  if (action.type === 'soft-delete') {
    return {
      title: 'Xóa người dùng',
      description: `Chuyển ${user.fullName} vào danh sách đã xóa? Có thể khôi phục lại sau.`,
      actionLabel: 'Xóa',
      tone: 'danger' as const,
    };
  }

  if (action.type === 'restore') {
    return {
      title: 'Khôi phục tài khoản',
      description: `Khôi phục ${user.fullName} về danh sách người dùng?`,
      actionLabel: 'Khôi phục',
      tone: 'success' as const,
    };
  }

  return {
    title: 'Xóa vĩnh viễn',
    description: `Xóa vĩnh viễn ${user.fullName}? Thao tác này không thể khôi phục.`,
    actionLabel: 'Xóa vĩnh viễn',
    tone: 'danger' as const,
  };
}

function getResultLabel(tab: UserTab) {
  if (tab === 'customers') return 'khách hàng';
  if (tab === 'deleted') return 'tài khoản đã xóa';
  return 'người dùng';
}

function isAuthError(message: string) {
  const normalized = message.toLowerCase();

  return (
    normalized.includes('token') || normalized.includes('đăng nhập') || normalized.includes('jwt')
  );
}
