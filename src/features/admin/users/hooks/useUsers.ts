'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  UserCreateRequest,
  UserFormValues,
  UserPaginationResponse,
  UserResponse,
  UserRoleOption,
  UserStatus,
  UserUpdateRequest,
} from '@/types/user.type';
import { useToast } from '@/components/ui';
import { getRoleLabel, isCustomer, isCustomerRoleName, isSuperAdmin } from '../utils/user.utils';

export const DEFAULT_USER_PASSWORD = '123456';

/** Ba tab của màn Quản lý Nhân sự. */
export type UserTab = 'users' | 'customers' | 'deleted';

export interface UserListFilters extends Record<string, string> {
  fullName: string;
  account: string;
  phoneNumber: string;
  employeeCode: string;
  gender: string;
  status: string;
  role: string;
}

const PAGE_FETCH_SIZE = 100;
const BULK_ACTION_CONCURRENCY = 10;
const EMPTY_FILTERS: UserListFilters = {
  fullName: '',
  account: '',
  phoneNumber: '',
  employeeCode: '',
  gender: 'ALL',
  status: 'ALL',
  role: 'ALL',
};

const EMPTY_FORM: UserFormValues = {
  fullName: '',
  email: '',
  phoneNumber: '',
  address: '',
  gender: 'OTHERS',
  dateOfBirth: '',
  avatarUrl: '',
};

export type UserBulkAction = 'lock' | 'unlock' | 'reset-password' | 'restore';

export interface UserBulkActionResult {
  succeededIds: number[];
  failed: number;
}

export function useUsers() {
  const toast = useToast();
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [deletedUsers, setDeletedUsers] = useState<UserResponse[]>([]);
  const [roles, setRoles] = useState<UserRoleOption[]>([]);
  const [currentUser, setCurrentUser] = useState<UserResponse | null>(null);

  const [filterValues, setFilterValues] = useState<UserListFilters>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<UserListFilters>(EMPTY_FILTERS);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [showDeleted, setShowDeleted] = useState(false);
  const [userTab, setUserTab] = useState<'users' | 'customers'>('users');

  const [form, setForm] = useState<UserFormValues>(EMPTY_FORM);
  const [editingUser, setEditingUser] = useState<UserResponse | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [detailUser, setDetailUser] = useState<UserResponse | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    const firstPage = await requestJson<UserPaginationResponse>(
      `/api/users?page=1&size=${PAGE_FETCH_SIZE}`
    );
    const pages = Math.max(1, firstPage.meta?.pages || 1);

    if (pages === 1) {
      setUsers(firstPage.result || []);
      return;
    }

    const remaining = await Promise.all(
      Array.from({ length: pages - 1 }, (_, index) =>
        requestJson<UserPaginationResponse>(`/api/users?page=${index + 2}&size=${PAGE_FETCH_SIZE}`)
      )
    );

    setUsers([firstPage, ...remaining].flatMap((page) => page.result || []));
  }, []);

  const loadDeletedUsers = useCallback(async () => {
    const data = await requestJson<UserResponse[]>('/api/users/deleted');
    setDeletedUsers(Array.isArray(data) ? data : []);
  }, []);

  const loadRoles = useCallback(async () => {
    try {
      const data = await requestJson<UserRoleOption[]>('/api/roles');
      setRoles(Array.isArray(data) ? data : []);
    } catch {
      // Tài khoản không có quyền xem vai trò (role/VIEW): không chặn cả trang,
      // ô lọc vai trò sẽ lấy danh sách vai trò từ chính danh sách người dùng.
      setRoles([]);
    }
  }, []);

  const loadCurrentUser = useCallback(async () => {
    try {
      setCurrentUser(await requestJson<UserResponse>('/api/auth/profile'));
    } catch {
      setCurrentUser(null);
    }
  }, []);

  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        await Promise.all([loadUsers(), loadDeletedUsers(), loadRoles(), loadCurrentUser()]);
      } catch (loadError) {
        if (active) {
          setError(getErrorMessage(loadError, 'Không tải được dữ liệu quản lý người dùng'));
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [loadCurrentUser, loadDeletedUsers, loadRoles, loadUsers]);

  const activeTab: UserTab = showDeleted ? 'deleted' : userTab;

  // Tab "Nhân viên" = nhân sự (không phải Customer), tab "Khách hàng" = vai trò Customer
  const staffUsers = useMemo(() => users.filter((user) => !isCustomer(user)), [users]);
  const customerUsers = useMemo(() => users.filter(isCustomer), [users]);
  const visibleUsers = showDeleted
    ? deletedUsers
    : userTab === 'customers'
      ? customerUsers
      : staffUsers;

  // Danh sách vai trò cho ô lọc: ưu tiên dữ liệu từ API, nếu không có thì lấy từ người dùng đang hiển thị
  const roleOptions = useMemo<UserRoleOption[]>(() => {
    const options = new Map<number, UserRoleOption>();

    if (roles.length > 0) {
      roles.forEach((role) => options.set(role.roleId, role));
    } else {
      visibleUsers.forEach((user) => {
        if (user.role && !options.has(user.role.roleId)) {
          options.set(user.role.roleId, {
            roleId: user.role.roleId,
            roleName: user.role.roleName,
            isActive: true,
            isSystem: false,
          });
        }
      });
    }

    return Array.from(options.values())
      .filter((role) => showDeleted || !isCustomerRoleName(role.roleName))
      .sort((a, b) => getRoleLabel(a).localeCompare(getRoleLabel(b), 'vi'));
  }, [roles, showDeleted, visibleUsers]);

  const filteredUsers = useMemo(() => {
    const fullName = appliedFilters.fullName.trim().toLowerCase();
    const account = appliedFilters.account.trim().toLowerCase();
    const phoneNumber = appliedFilters.phoneNumber.trim().toLowerCase();
    const employeeCode = appliedFilters.employeeCode.trim().toLowerCase();

    return visibleUsers.filter((user) => {
      const matchesName = !fullName || user.fullName.toLowerCase().includes(fullName);
      const matchesAccount =
        !account ||
        user.email.toLowerCase().includes(account) ||
        (user.phoneNumber || '').toLowerCase().includes(account);
      const matchesPhone =
        !phoneNumber || (user.phoneNumber || '').toLowerCase().includes(phoneNumber);
      const matchesEmployeeCode =
        !employeeCode || (user.employeeCode || '').toLowerCase().includes(employeeCode);
      const matchesGender =
        appliedFilters.gender === 'ALL' || user.gender === appliedFilters.gender;
      const matchesStatus =
        appliedFilters.status === 'ALL' ||
        (appliedFilters.status === 'ACTIVE' ? user.isActive : !user.isActive);
      const matchesRole =
        appliedFilters.role === 'ALL' || String(user.role?.roleId ?? '') === appliedFilters.role;

      return (
        matchesName &&
        matchesAccount &&
        matchesPhone &&
        matchesEmployeeCode &&
        matchesGender &&
        matchesStatus &&
        matchesRole
      );
    });
  }, [appliedFilters, visibleUsers]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / rowsPerPage));
  const paginatedUsers = filteredUsers.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage
  );

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const clearFeedback = useCallback(() => {
    setError(null);
  }, []);

  const resetFilters = useCallback(() => {
    setFilterValues(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
    setCurrentPage(1);
  }, []);

  function openCreateModal() {
    clearFeedback();
    setEditingUser(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  }

  function openEditModal(user: UserResponse) {
    clearFeedback();
    setEditingUser(user);
    setForm({
      fullName: user.fullName,
      email: user.email,
      phoneNumber: user.phoneNumber || '',
      address: user.address || '',
      gender: user.gender || 'OTHERS',
      dateOfBirth: user.dateOfBirth || '',
      avatarUrl: user.avatarUrl || '',
    });
    setFormOpen(true);
  }

  async function openDetail(user: UserResponse) {
    clearFeedback();
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailUser(user);
    try {
      setDetailUser(await requestJson<UserResponse>(`/api/users/${user.userId}`));
    } catch (detailError) {
      setError(getErrorMessage(detailError, 'Không tải được chi tiết người dùng'));
    } finally {
      setDetailLoading(false);
    }
  }

  function closeDetail() {
    setDetailOpen(false);
    setDetailUser(null);
  }

  function updateForm(patch: Partial<UserFormValues>) {
    setForm((current) => ({ ...current, ...patch }));
  }

  async function submitUser(event: FormEvent<HTMLFormElement>): Promise<boolean> {
    event.preventDefault();
    clearFeedback();

    const fullName = form.fullName.trim();
    const email = form.email.trim().toLowerCase();

    if (!fullName) {
      setError('Họ và tên không được để trống');
      return false;
    }
    if (!email) {
      setError('Email không được để trống');
      return false;
    }
    const wasCreated = !editingUser;
    setSaving(true);
    try {
      if (editingUser) {
        const payload: UserUpdateRequest = {
          fullName,
          email,
          avatarUrl: nullableText(form.avatarUrl),
          phoneNumber: nullableText(form.phoneNumber),
          address: nullableText(form.address),
          gender: form.gender,
          dateOfBirth: form.dateOfBirth || null,
        };

        await requestJson(`/api/users/${editingUser.userId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        toast.success(`Đã cập nhật người dùng ${fullName}`);
      } else {
        const payload: UserCreateRequest = {
          fullName,
          email,
          password: DEFAULT_USER_PASSWORD,
          avatarUrl: nullableText(form.avatarUrl),
          phoneNumber: nullableText(form.phoneNumber),
          address: nullableText(form.address),
          gender: form.gender,
          dateOfBirth: form.dateOfBirth || null,
        };

        await requestJson('/api/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        toast.success(`Đã tạo nhân viên ${fullName}. Mật khẩu mặc định: ${DEFAULT_USER_PASSWORD}`);
      }

      setFormOpen(false);
      setEditingUser(null);
      await Promise.all([loadUsers(), loadDeletedUsers()]);
      if (wasCreated) {
        setShowDeleted(false);
        setUserTab('users');
        resetFilters();
      }
      return wasCreated;
    } catch (submitError) {
      setError(getErrorMessage(submitError, 'Không lưu được người dùng'));
      return false;
    } finally {
      setSaving(false);
    }
  }

  function toggleDeletedView() {
    setShowDeleted((current) => !current);
    resetFilters();
    clearFeedback();
  }

  function selectTab(tab: UserTab) {
    if (tab === activeTab) return;

    setShowDeleted(tab === 'deleted');
    if (tab !== 'deleted') setUserTab(tab);
    resetFilters();
    clearFeedback();
  }

  function updateFilter(name: keyof UserListFilters, value: string) {
    setFilterValues((current) => ({ ...current, [name]: value }));
  }

  function submitSearch() {
    setAppliedFilters({ ...filterValues });
    setCurrentPage(1);
  }

  function isSecurityActionDisabled(user: UserResponse) {
    return currentUser?.userId === user.userId || isSuperAdmin(user);
  }

  async function executeBulkAction(userIds: number[], action: UserBulkAction) {
    setSaving(true);
    clearFeedback();

    try {
      const uniqueIds = Array.from(new Set(userIds));
      const source = action === 'restore' ? deletedUsers : users;
      const selectedUsers = source.filter((item) => uniqueIds.includes(item.userId));

      if (
        uniqueIds.length === 0 ||
        uniqueIds.length !== userIds.length ||
        selectedUsers.length !== uniqueIds.length ||
        (action !== 'restore' && selectedUsers.some(isSecurityActionDisabled))
      ) {
        throw new Error('Danh sách chọn không hợp lệ hoặc có tài khoản không thể thao tác');
      }

      const results: PromiseSettledResult<number>[] = [];
      for (let offset = 0; offset < selectedUsers.length; offset += BULK_ACTION_CONCURRENCY) {
        const batch = selectedUsers.slice(offset, offset + BULK_ACTION_CONCURRENCY);
        results.push(
          ...(await Promise.allSettled(
            batch.map(async (item) => {
              if (action === 'lock' || action === 'unlock') {
                const status: UserStatus = action === 'lock' ? 'LOCKED' : 'ACTIVE';
                await requestJson(`/api/users/${item.userId}/status`, {
                  method: 'PUT',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ status }),
                });
              } else {
                const endpoint =
                  action === 'restore'
                    ? `/api/users/${item.userId}/restore`
                    : `/api/users/${item.userId}/reset-password`;
                await requestJson(endpoint, { method: 'PUT' });
              }

              return item.userId;
            })
          ))
        );
      }

      const succeededIds = results.flatMap((result) =>
        result.status === 'fulfilled' ? [result.value] : []
      );
      const failed = results.length - succeededIds.length;

      if (succeededIds.length > 0) {
        try {
          if (action === 'lock' || action === 'unlock') await loadUsers();
          if (action === 'restore') await Promise.all([loadUsers(), loadDeletedUsers()]);
        } catch (refreshError) {
          setError(
            getErrorMessage(
              refreshError,
              'Thao tác đã hoàn tất nhưng không làm mới được danh sách người dùng'
            )
          );
        }
      }

      const successMessage =
        action === 'lock'
          ? `Đã khóa ${succeededIds.length} tài khoản`
          : action === 'unlock'
            ? `Đã mở khóa ${succeededIds.length} tài khoản`
            : action === 'reset-password'
              ? `Đã đặt lại mật khẩu cho ${succeededIds.length} tài khoản về ${DEFAULT_USER_PASSWORD}`
              : `Đã khôi phục ${succeededIds.length} tài khoản`;

      if (failed === 0) {
        toast.success(successMessage);
      } else {
        toast.error(
          `${successMessage}; ${failed} tài khoản thất bại. Vui lòng kiểm tra và thử lại.`
        );
      }

      return { succeededIds, failed } satisfies UserBulkActionResult;
    } catch (actionError) {
      setError(getErrorMessage(actionError, 'Thao tác với người dùng thất bại'));
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function deleteSelectedUsers(userIds: number[], permanently: boolean) {
    setSaving(true);
    try {
      const source = permanently ? deletedUsers : users;
      const selectedUsers = source.filter((item) => userIds.includes(item.userId));

      if (selectedUsers.length !== userIds.length || selectedUsers.some(isSecurityActionDisabled)) {
        throw new Error('Danh sách chọn không hợp lệ hoặc có tài khoản không thể xóa');
      }

      const results = await Promise.allSettled(
        selectedUsers.map((item) =>
          requestJson(`/api/users/${item.userId}${permanently ? '/hard' : ''}`, {
            method: 'DELETE',
          })
        )
      );
      const succeeded = results.filter((result) => result.status === 'fulfilled').length;
      const failed = results.length - succeeded;

      await Promise.all([loadUsers(), loadDeletedUsers()]);

      if (failed === 0) {
        toast.success(
          permanently
            ? `Đã xóa vĩnh viễn ${succeeded} tài khoản`
            : `Đã chuyển ${succeeded} tài khoản vào danh sách đã xóa`
        );
      } else {
        toast.error(
          `Đã xóa ${succeeded} mục; ${failed} mục thất bại. Vui lòng kiểm tra và thử lại.`
        );
      }

      return { succeeded, failed };
    } catch (deleteError) {
      setError(getErrorMessage(deleteError, 'Không thể xóa các tài khoản đã chọn'));
      return null;
    } finally {
      setSaving(false);
    }
  }

  return {
    users,
    deletedUsers,
    roles,
    roleOptions,
    filteredUsers,
    paginatedUsers,
    totalPages,
    filterValues,
    rowsPerPage,
    currentPage,
    showDeleted,
    activeTab,
    form,
    editingUser,
    formOpen,
    detailUser,
    detailOpen,
    detailLoading,
    loading,
    saving,
    error,
    setRowsPerPage,
    setCurrentPage,
    setFormOpen,
    openCreateModal,
    openEditModal,
    openDetail,
    closeDetail,
    updateForm,
    submitUser,
    executeBulkAction,
    toggleDeletedView,
    selectTab,
    updateFilter,
    submitSearch,
    resetFilters,
    isSecurityActionDisabled,
    deleteSelectedUsers,
    clearFeedback,
  };
}

async function requestJson<T = unknown>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, options);
  const text = await response.text();
  const data = text ? safeParseJson(text) : null;

  if (!response.ok) {
    const message =
      data && typeof data === 'object' && 'message' in data && typeof data.message === 'string'
        ? data.message
        : 'Có lỗi xảy ra, vui lòng thử lại';
    throw new Error(message);
  }

  return data as T;
}

function safeParseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function nullableText(value: string) {
  const normalized = value.trim();
  return normalized || null;
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}
