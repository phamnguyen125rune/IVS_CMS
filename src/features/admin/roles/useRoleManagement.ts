'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useToast } from '@/components/ui';
import { UserService } from '@/services/user.service';

import { RolePermissions, RoleUser2 } from '@/types';
import { isCustomerRoleName } from '@/features/admin/users/utils/user.utils';

import { useRole } from './useRole';

const userService = new UserService();

export function useRoleManagement() {
  const toast = useToast();

  // =========================================================
  // ROLE API
  // =========================================================

  const {
    roles,
    loading,
    saving,
    error,

    fetchRoles,
    fetchRoleMembers,
    saveRoleMembers,
    searchUsersNotInRole,
    setUsersToDefaultRole,

    createRole,
    updateRole,
    deleteRole,
  } = useRole();

  // =========================================================
  // SELECTED ROLE
  // =========================================================

  const [currentUserId, setCurrentUserId] = useState<number | null>(null);

  const [selectedRole, setSelectedRole] = useState<RolePermissions | null>(null);

  const [members, setMembers] = useState<RoleUser2[]>([]);

  // Nhân sự mới đã xác nhận trong modal nhưng chưa lưu Backend
  const [addedMembers, setAddedMembers] = useState<RoleUser2[]>([]);

  // Nhân sự đã đánh dấu bỏ khỏi nhóm nhưng chưa lưu Backend
  const [removedUserIds, setRemovedUserIds] = useState<number[]>([]);

  const hasChanged = addedMembers.length > 0 || removedUserIds.length > 0;

  // =========================================================
  // ADD MEMBER MODAL
  // =========================================================

  const [isAddMemberModalOpen, setIsAddMemberModalOpen] = useState(false);

  const [availableMembers, setAvailableMembers] = useState<RoleUser2[]>([]);

  const [selectedNewMembers, setSelectedNewMembers] = useState<RoleUser2[]>([]);

  const [memberSearchKeyword, setMemberSearchKeyword] = useState('');

  const [searchingMembers, setSearchingMembers] = useState(false);

  const [addMemberError, setAddMemberError] = useState<string | null>(null);

  const filterCustomerAccounts = (users: RoleUser2[]) =>
    users.filter(
      (user) => !isCustomerRoleName(roles.find((role) => role.roleId === user.roleId)?.roleName)
    );

  // =========================================================
  // ROLE FORM MODAL
  // =========================================================

  const [showRoleModal, setShowRoleModal] = useState(false);

  const [editingRole, setEditingRole] = useState<RolePermissions | null>(null);

  const [roleName, setRoleName] = useState('');

  const [roleDescription, setRoleDescription] = useState('');

  // =========================================================
  // DELETE ROLE
  // =========================================================

  const [deleteTarget, setDeleteTarget] = useState<RolePermissions | null>(null);

  // =========================================================
  // SELECT ROLE
  // =========================================================

  const handleSelectRole = async (role: RolePermissions) => {
    setSelectedRole(role);

    setMembers([]);
    setAddedMembers([]);
    setRemovedUserIds([]);

    setIsAddMemberModalOpen(false);
    setAvailableMembers([]);
    setSelectedNewMembers([]);
    setMemberSearchKeyword('');
    setAddMemberError(null);

    try {
      const users = await fetchRoleMembers(role.roleId);

      setMembers(users);
    } catch (err) {
      console.error('Không thể tải thành viên của nhóm:', err);

      toast.error('Không thể tải danh sách thành viên.');
    }
  };

  // Tự động chọn nhóm đầu tiên khi mới vào trang (giống màn hình Phân quyền)
  useEffect(() => {
    if (roles.length === 0) {
      return;
    }

    if (selectedRole) {
      const updated = roles.find((item) => item.roleId === selectedRole.roleId);
      if (updated && updated !== selectedRole) {
        setSelectedRole(updated);
      }
      return;
    }

    void handleSelectRole(roles[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roles]);

  // =========================================================
  // CURRENT USER
  // =========================================================

  useEffect(() => {
    const loadCurrentUser = async () => {
      try {
        const profile = await userService.getMyProfile();

        console.log('PROFILE:', profile);
        console.log('CURRENT USER ID FROM API:', profile.userId);

        setCurrentUserId(profile.userId);
      } catch (error) {
        console.error('Không thể lấy thông tin user hiện tại:', error);
      }
    };

    loadCurrentUser();
  }, []);

  useEffect(() => {
    console.log('CURRENT USER ID STATE:', currentUserId);
  }, [currentUserId]);

  // =========================================================
  // MEMBER - REMOVE (ĐÁNH DẤU CHỜ BỎ, CHƯA XÓA NGAY)
  // =========================================================

  const handleRemoveMembers = (userIds: number[]) => {
    const uniqueIds = Array.from(new Set(userIds));
    if (uniqueIds.length === 0) {
      return;
    }

    let skippedCurrentUser = false;
    const newIdsToCancel: number[] = [];
    const existingIdsToMark: number[] = [];

    uniqueIds.forEach((userId) => {
      if (userId === currentUserId) {
        skippedCurrentUser = true;
        return;
      }

      const isNewMember = addedMembers.some((user) => user.userId === userId);
      if (isNewMember) {
        newIdsToCancel.push(userId);
      } else if (members.some((user) => user.userId === userId)) {
        existingIdsToMark.push(userId);
      }
    });

    if (newIdsToCancel.length > 0) {
      const cancelSet = new Set(newIdsToCancel);
      setMembers((prev) => prev.filter((user) => !cancelSet.has(user.userId)));
      setAddedMembers((prev) => prev.filter((user) => !cancelSet.has(user.userId)));
    }

    if (existingIdsToMark.length > 0) {
      setRemovedUserIds((prev) => {
        const next = new Set(prev);
        existingIdsToMark.forEach((id) => next.add(id));
        return Array.from(next);
      });
    }

    if (skippedCurrentUser) {
      toast.warning('Không thể bỏ tài khoản đang đăng nhập khỏi nhóm.');
    }

    if (existingIdsToMark.length > 0) {
      toast.info(
        `Đã đánh dấu bỏ ${existingIdsToMark.length} thành viên. Nhấn Lưu thay đổi để xác nhận.`
      );
    } else if (newIdsToCancel.length > 0) {
      toast.info(`Đã hủy ${newIdsToCancel.length} thành viên chờ thêm.`);
    }
  };

  const handleKeepMembers = (userIds: number[]) => {
    const idSet = new Set(userIds);
    const unmarkedCount = removedUserIds.filter((id) => idSet.has(id)).length;
    if (unmarkedCount === 0) {
      toast.warning('Không có thành viên đang chờ bỏ trong lựa chọn hiện tại.');
      return;
    }

    setRemovedUserIds((prev) => prev.filter((id) => !idSet.has(id)));
    toast.success(`Đã giữ lại ${unmarkedCount} thành viên trong nhóm.`);
  };

  const handleRemoveMember = (userId: number) => {
    handleRemoveMembers([userId]);
  };

  // =========================================================
  // MEMBER - SAVE
  // =========================================================

  const handleSaveMembers = async () => {
    if (!selectedRole || saving) {
      return;
    }

    if (addedMembers.length === 0 && removedUserIds.length === 0) {
      toast.warning('Chưa có thay đổi nào để lưu.');
      return;
    }

    const roleId = selectedRole.roleId;

    // Lấy snapshot dữ liệu tại thời điểm nhấn lưu
    const pendingAddedMembers = [...addedMembers];
    const pendingRemovedUserIds = [...removedUserIds];
    const pendingRemovedSet = new Set(pendingRemovedUserIds);

    try {
      // -----------------------------------------------------
      // SAVE NEW MEMBERS (loại trừ những thành viên đã đánh dấu bỏ)
      // -----------------------------------------------------

      if (pendingAddedMembers.length > 0) {
        const nextMembers = members.filter((user) => !pendingRemovedSet.has(user.userId));
        await saveRoleMembers(roleId, nextMembers);

        // Chỉ xóa trạng thái chờ sau khi API thành công
        setAddedMembers((prev) =>
          prev.filter((user) => !pendingAddedMembers.some((added) => added.userId === user.userId))
        );
      }

      // -----------------------------------------------------
      // REMOVE OLD MEMBERS
      // -----------------------------------------------------

      if (pendingRemovedUserIds.length > 0) {
        await setUsersToDefaultRole(pendingRemovedUserIds);

        // Chỉ xóa trạng thái chờ sau khi API thành công
        setRemovedUserIds((prev) =>
          prev.filter((userId) => !pendingRemovedUserIds.includes(userId))
        );
      }

      toast.success('Đã lưu thay đổi thành viên.');

      // -----------------------------------------------------
      // RELOAD MEMBERS & ROLES COUNT
      // -----------------------------------------------------

      try {
        const [updatedMembers] = await Promise.all([fetchRoleMembers(roleId), fetchRoles()]);

        setMembers(updatedMembers);
      } catch (reloadError) {
        console.error('Không thể tải lại danh sách thành viên:', reloadError);

        toast.error('Đã lưu thành công nhưng không thể tải lại danh sách.');
      }
    } catch (error) {
      console.error('Lỗi khi lưu thay đổi thành viên:', error);

      toast.error(error instanceof Error ? error.message : 'Không thể lưu thay đổi thành viên.');
    }
  };

  // =========================================================
  // MEMBER - RESET
  // =========================================================

  const handleReset = async () => {
    if (!selectedRole || saving) {
      return;
    }

    try {
      const data = await fetchRoleMembers(selectedRole.roleId);

      setMembers(data);

      setAddedMembers([]);
      setRemovedUserIds([]);

      // Xóa trạng thái modal nếu đang mở
      setIsAddMemberModalOpen(false);
      setAvailableMembers([]);
      setSelectedNewMembers([]);
      setMemberSearchKeyword('');
      setAddMemberError(null);

      toast.success('Đã hoàn tác các thay đổi.');
    } catch (error) {
      console.error('Không thể hoàn tác thay đổi:', error);

      toast.error('Không thể tải lại danh sách thành viên.');
    }
  };

  // =========================================================
  // ADD MEMBER MODAL - OPEN
  // =========================================================

  const openAddMemberModal = async () => {
    if (!selectedRole) {
      return;
    }

    setIsAddMemberModalOpen(true);

    setMemberSearchKeyword('');
    setSelectedNewMembers([]);
    setAvailableMembers([]);
    setAddMemberError(null);

    try {
      setSearchingMembers(true);

      const data = await searchUsersNotInRole(selectedRole.roleId, '');

      setAvailableMembers(
        filterCustomerAccounts(data).filter(
          (user) => !members.some((member) => member.userId === user.userId)
        )
      );
    } catch (err) {
      console.error('Failed to load available members:', err);

      setAddMemberError(err instanceof Error ? err.message : 'Không thể tải danh sách thành viên');
    } finally {
      setSearchingMembers(false);
    }
  };

  // =========================================================
  // ADD MEMBER MODAL - CLOSE
  // =========================================================

  const closeAddMemberModal = () => {
    // Đóng modal và hủy các lựa chọn chưa nhấn Hoàn tất
    setIsAddMemberModalOpen(false);

    setAvailableMembers([]);
    setSelectedNewMembers([]);
    setMemberSearchKeyword('');
    setAddMemberError(null);
  };

  // =========================================================
  // ADD MEMBER MODAL - SEARCH
  // =========================================================

  const handleSearchMembers = async (e: FormEvent) => {
    e.preventDefault();

    if (!selectedRole) {
      return;
    }

    try {
      setSearchingMembers(true);
      setAddMemberError(null);

      const data = await searchUsersNotInRole(selectedRole.roleId, memberSearchKeyword.trim());

      setAvailableMembers(
        filterCustomerAccounts(data).filter(
          (user) =>
            // Không hiển thị nhân sự đã có trong nhóm
            !members.some((member) => member.userId === user.userId) &&
            // Không hiển thị nhân sự đã chọn trong modal
            !selectedNewMembers.some((member) => member.userId === user.userId)
        )
      );
    } catch (err) {
      console.error('Failed to search members:', err);

      setAddMemberError(err instanceof Error ? err.message : 'Không thể tìm kiếm thành viên');

      setAvailableMembers([]);
    } finally {
      setSearchingMembers(false);
    }
  };

  // =========================================================
  // ADD MEMBER MODAL - SELECT
  // =========================================================

  const handleSelectMember = (user: RoleUser2) => {
    console.log('USER CLICKED:', user);
    console.log('CURRENT MEMBERS:', members);
    console.log('SELECTED NEW MEMBERS:', selectedNewMembers);

    // Giữ nguyên phần logic bên dưới
    const alreadyInGroup = members.some((member) => member.userId === user.userId);

    const alreadySelected = selectedNewMembers.some((member) => member.userId === user.userId);

    if (alreadyInGroup || alreadySelected) {
      return;
    }

    // Thêm vào danh sách tạm bên phải
    setSelectedNewMembers((prev) => {
      if (prev.some((member) => member.userId === user.userId)) {
        return prev;
      }

      return [...prev, user];
    });

    // Loại khỏi danh sách bên trái
    setAvailableMembers((prev) => prev.filter((item) => item.userId !== user.userId));
  };

  // =========================================================
  // ADD MEMBER MODAL - CANCEL SELECTED MEMBER (X)
  // =========================================================

  const handleCancelAddMember = (user: RoleUser2) => {
    // Xóa khỏi danh sách đã chọn bên phải
    setSelectedNewMembers((prev) => prev.filter((item) => item.userId !== user.userId));

    // Trả nhân sự về danh sách bên trái
    setAvailableMembers((prev) => {
      const alreadyExists = prev.some((item) => item.userId === user.userId);

      if (alreadyExists) {
        return prev;
      }

      return [...prev, user];
    });
  };

  // =========================================================
  // ADD MEMBER MODAL - COMPLETE
  // =========================================================

  const handleCompleteAddMembers = () => {
    if (!selectedRole || selectedNewMembers.length === 0) {
      return;
    }

    const newMembers = selectedNewMembers.filter(
      (user) =>
        !members.some((member) => member.userId === user.userId) &&
        !addedMembers.some((member) => member.userId === user.userId)
    );

    if (newMembers.length === 0) {
      closeAddMemberModal();
      return;
    }

    // -----------------------------------------------------
    // UPDATE UI ONLY - NO API CALL
    // -----------------------------------------------------

    setMembers((prev) => {
      const existingIds = new Set(prev.map((member) => member.userId));

      return [...prev, ...newMembers.filter((user) => !existingIds.has(user.userId))];
    });

    // Ghi nhận nhân sự mới đang chờ lưu
    setAddedMembers((prev) => {
      const existingIds = new Set(prev.map((member) => member.userId));

      return [...prev, ...newMembers.filter((user) => !existingIds.has(user.userId))];
    });

    // Đóng modal
    setIsAddMemberModalOpen(false);

    setSelectedNewMembers([]);
    setAvailableMembers([]);
    setMemberSearchKeyword('');
    setAddMemberError(null);

    toast.success(
      `Đã thêm ${newMembers.length} nhân sự vào danh sách chờ lưu. Nhấn Lưu thay đổi để xác nhận.`
    );
  };

  // =========================================================
  // CREATE / EDIT ROLE
  // =========================================================

  const openCreateModal = () => {
    setEditingRole(null);

    setRoleName('');
    setRoleDescription('');

    setShowRoleModal(true);
  };

  const openEditModal = (role: RolePermissions) => {
    setEditingRole(role);

    setRoleName(role.roleName);
    setRoleDescription(role.roleDescription || '');

    setShowRoleModal(true);
  };

  const closeRoleModal = () => {
    setShowRoleModal(false);

    setEditingRole(null);

    setRoleName('');
    setRoleDescription('');
  };

  const handleSubmitRole = async (e: FormEvent) => {
    e.preventDefault();

    if (!roleName.trim()) {
      return;
    }

    try {
      if (editingRole) {
        await updateRole(editingRole.roleId, {
          roleName: roleName.trim(),
          roleDescription: roleDescription.trim(),
        });
      } else {
        await createRole({
          roleName: roleName.trim(),
          roleDescription: roleDescription.trim(),
        });
      }

      await fetchRoles();

      toast.success(editingRole ? 'Đã cập nhật role.' : 'Đã tạo role mới.');

      closeRoleModal();
    } catch (error) {
      console.error('Lỗi lưu role:', error);

      toast.error(editingRole ? 'Cập nhật role thất bại' : 'Tạo role thất bại');
    }
  };

  // =========================================================
  // DELETE ROLE
  // =========================================================

  const handleDeleteRole = async (role: RolePermissions) => {
    try {
      await deleteRole(role.roleId);

      if (selectedRole?.roleId === role.roleId) {
        setSelectedRole(null);

        setMembers([]);
        setAddedMembers([]);
        setRemovedUserIds([]);

        setIsAddMemberModalOpen(false);
        setAvailableMembers([]);
        setSelectedNewMembers([]);
        setMemberSearchKeyword('');
        setAddMemberError(null);
      }

      setDeleteTarget(null);

      await fetchRoles();

      toast.success(`Đã xóa role ${role.roleName}.`);
    } catch (error) {
      console.error('Lỗi xóa role:', error);

      toast.error('Xóa role thất bại');
    }
  };

  // =========================================================
  // RETURN
  // =========================================================

  return {
    // API state
    roles,
    loading,
    saving,
    error,

    // User
    currentUserId,

    // Selected role
    selectedRole,
    members,
    addedMembers,
    removedUserIds,
    hasChanged,

    // Add member
    isAddMemberModalOpen,
    availableMembers,
    selectedNewMembers,
    memberSearchKeyword,
    searchingMembers,
    addMemberError,

    // Role form
    showRoleModal,
    editingRole,
    roleName,
    roleDescription,

    // Delete
    deleteTarget,

    // Selected role
    handleSelectRole,

    // Member
    handleRemoveMember,
    handleRemoveMembers,
    handleKeepMembers,
    handleSaveMembers,
    handleReset,

    // Add member
    openAddMemberModal,
    closeAddMemberModal,
    handleSearchMembers,
    handleSelectMember,
    handleCancelAddMember,
    handleCompleteAddMembers,

    // Role
    openCreateModal,
    openEditModal,
    closeRoleModal,
    handleSubmitRole,

    // Delete
    setDeleteTarget,
    handleDeleteRole,

    // Input setters
    setMemberSearchKeyword,
    setRoleName,
    setRoleDescription,
  };
}
