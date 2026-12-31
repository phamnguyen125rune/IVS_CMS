'use client';

import { useState } from 'react';

import { useAdminPageHeader } from '@/components/layout/admin/AdminPageHeaderContext';

import { useRoleManagement } from './useRoleManagement';

import MemberPanel from './components/MemberPanel';
import RoleList from './components/RoleList';

import AddMemberModal from './components/modal/AddMemberModal';
import RoleFormModal from './components/modal/RoleFormModal';
import DeleteRoleModal from './components/modal/DeleteRoleModal';

import styles from './Role.module.css';

export default function RoleManagement() {
  useAdminPageHeader({
    title: 'Quản lý nhóm tài khoản',
    description: 'Quản lý nhóm và danh sách thành viên thuộc từng nhóm tài khoản trong hệ thống.',
  });

  const [isRolePanelCollapsed, setIsRolePanelCollapsed] = useState(false);

  const {
    roles,
    loading,
    saving,
    error,

    currentUserId,

    selectedRole,
    members,
    addedMembers,
    removedUserIds,
    hasChanged,

    isAddMemberModalOpen,
    availableMembers,
    selectedNewMembers,
    memberSearchKeyword,
    searchingMembers,
    addMemberError,

    showRoleModal,
    editingRole,
    roleName,
    roleDescription,

    deleteTarget,

    handleSelectRole,
    handleRemoveMembers,
    handleKeepMembers,
    handleSaveMembers,
    handleReset,

    openAddMemberModal,
    closeAddMemberModal,
    handleSearchMembers,
    handleSelectMember,
    handleCancelAddMember,
    handleCompleteAddMembers,

    openCreateModal,
    openEditModal,
    closeRoleModal,
    handleSubmitRole,

    setDeleteTarget,
    handleDeleteRole,

    setMemberSearchKeyword,
    setRoleName,
    setRoleDescription,
  } = useRoleManagement();

  return (
    <div className="relative flex min-h-0 flex-col gap-2 text-text lg:h-full lg:overflow-hidden">
      {error && <div className={styles.errorBox}>{error}</div>}

      <div
        className={
          isRolePanelCollapsed
            ? 'flex min-h-0 flex-1 flex-col gap-2'
            : 'grid min-h-0 flex-1 grid-cols-1 gap-2 lg:grid-cols-[minmax(19rem,0.85fr)_minmax(0,2fr)] lg:grid-rows-[minmax(0,1fr)]'
        }
      >
        <RoleList
          roles={roles}
          selectedRole={selectedRole}
          loading={loading}
          saving={saving}
          collapsed={isRolePanelCollapsed}
          onToggleCollapsed={() => setIsRolePanelCollapsed((current) => !current)}
          onSelectRole={handleSelectRole}
          onCreate={openCreateModal}
          onEdit={openEditModal}
          onDelete={setDeleteTarget}
        />

        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          {selectedRole ? (
            <MemberPanel
              currentUserId={currentUserId}
              role={selectedRole}
              members={members}
              addedMembers={addedMembers}
              removedUserIds={removedUserIds}
              loading={loading}
              saving={saving}
              hasChanged={hasChanged}
              onAddMember={openAddMemberModal}
              onSave={handleSaveMembers}
              onReset={handleReset}
              onRemoveMembers={handleRemoveMembers}
              onKeepMembers={handleKeepMembers}
            />
          ) : (
            <div className="flex min-h-0 flex-1 flex-col items-center justify-center rounded-lg border border-border bg-surface p-8 text-center">
              <h3 className="text-base font-semibold text-text">Chọn một nhóm</h3>
              <p className="mt-1 text-sm text-text-muted">
                Nhấn nút Chọn ở bảng bên trái để xem và quản lý danh sách thành viên.
              </p>
            </div>
          )}
        </div>
      </div>

      {selectedRole && (
        <AddMemberModal
          open={isAddMemberModalOpen}
          role={selectedRole}
          roles={roles}
          members={members}
          availableMembers={availableMembers}
          selectedNewMembers={selectedNewMembers}
          searching={searchingMembers}
          saving={saving}
          error={addMemberError}
          searchKeyword={memberSearchKeyword}
          onSearchKeywordChange={setMemberSearchKeyword}
          onClose={closeAddMemberModal}
          onSearch={handleSearchMembers}
          onSelectMember={handleSelectMember}
          onCancelMember={handleCancelAddMember}
          onComplete={handleCompleteAddMembers}
        />
      )}

      <RoleFormModal
        open={showRoleModal}
        editingRole={editingRole}
        roleName={roleName}
        roleDescription={roleDescription}
        onRoleNameChange={setRoleName}
        onRoleDescriptionChange={setRoleDescription}
        onClose={closeRoleModal}
        onSubmit={handleSubmitRole}
      />

      <DeleteRoleModal
        role={deleteTarget}
        saving={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            handleDeleteRole(deleteTarget);
          }
        }}
      />
    </div>
  );
}
