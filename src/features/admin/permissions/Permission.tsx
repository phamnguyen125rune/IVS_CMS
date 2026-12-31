'use client';

import React from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Lock,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
} from 'lucide-react';

import { LIST_BUTTON_STYLES } from '@/components/admin/list-management';
import { useAdminPageHeader } from '@/components/layout/admin/AdminPageHeaderContext';
import { Skeleton } from '@/components/ui/Skeleton';

import { usePermissions } from './usePermissions';
import styles from './Permissions.module.css';

const ACTION_LABELS: Record<string, string> = {
  VIEW: 'Xem',
  CREATE: 'Tạo',
  UPDATE: 'Sửa',
  DELETE: 'Xóa',
};

const getActionLabel = (actionName: string) =>
  ACTION_LABELS[actionName.toUpperCase()] ?? actionName;

export default function PermissionPage() {
  useAdminPageHeader({
    title: 'Quản lý quyền truy cập',
    description: 'Quản lý quyền các nhóm tài khoản cho từng màn hình trong hệ thống.',
  });

  const {
    roles,
    apis,
    actions,
    selectedRole,
    setSelectedRole,
    rolePermissions,
    hasPermission,
    isActionSupported,
    handleSetPermissions,
    handleRestorePermissions,
    handleSave,
    isLoading,
  } = usePermissions();

  const [roleSearchInput, setRoleSearchInput] = React.useState('');
  const [roleSearch, setRoleSearch] = React.useState('');
  const [isRolePanelCollapsed, setIsRolePanelCollapsed] = React.useState(false);
  const selectedRoleData = roles.find((role) => role.roleId === selectedRole);
  const normalizedRoleSearch = roleSearch.trim().toLowerCase();
  const filteredRoles = roles.filter((role) =>
    role.roleName.toLowerCase().includes(normalizedRoleSearch)
  );
  const supportedPermissions = apis.flatMap((api) =>
    actions
      .filter((action) => isActionSupported(api.apiLink, action.actionName.toUpperCase()))
      .map((action) => ({
        apiLink: api.apiLink,
        actionName: action.actionName.toUpperCase(),
      }))
  );
  const areAllPermissionsSelected =
    supportedPermissions.length > 0 &&
    supportedPermissions.every((permission) =>
      hasPermission(permission.apiLink, permission.actionName)
    );

  const handleRoleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setRoleSearch(roleSearchInput.trim());
  };

  const totalPermissions = apis.reduce((total, api) => total + (api.actions?.length ?? 0), 0);

  const enabledPermissions = rolePermissions.filter((permission) => {
    const [apiLink, actionName] = permission.split(':');

    return isActionSupported(apiLink, actionName);
  }).length;

  const skeletonActionCount = actions.length > 0 ? actions.length : 4;

  return (
    <div className="relative flex min-h-0 flex-col text-text lg:h-full lg:overflow-hidden">
      <div
        className={
          isRolePanelCollapsed
            ? 'flex min-h-0 flex-1 flex-col gap-2'
            : 'grid min-h-0 flex-1 grid-cols-1 gap-2 lg:grid-cols-[minmax(19rem,0.85fr)_minmax(0,2fr)] lg:grid-rows-[minmax(0,1fr)]'
        }
      >
        <aside
          className={`min-w-0 rounded-lg border border-border bg-surface ${
            isRolePanelCollapsed
              ? 'shrink-0 px-3 py-2.5'
              : 'flex min-h-0 flex-col overflow-hidden p-3 lg:h-full'
          }`}
        >
          <div
            className={`flex shrink-0 ${
              isRolePanelCollapsed ? 'flex-wrap items-center gap-2.5' : 'items-center gap-2'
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
              onClick={() => setIsRolePanelCollapsed((collapsed) => !collapsed)}
              aria-expanded={!isRolePanelCollapsed}
              aria-controls="permission-role-picker-content"
              aria-label={
                isRolePanelCollapsed ? 'Mở rộng danh sách nhóm' : 'Thu gọn danh sách nhóm'
              }
              title={isRolePanelCollapsed ? 'Mở rộng danh sách nhóm' : 'Thu gọn danh sách nhóm'}
            >
              {isRolePanelCollapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
              <span>{isRolePanelCollapsed ? 'Mở danh sách' : 'Thu gọn'}</span>
            </button>

            <div className="flex min-w-0 flex-1 items-center gap-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-surface-secondary text-text-secondary">
                <ShieldCheck size={16} />
              </div>

              <div className="min-w-0 flex-1">
                {isRolePanelCollapsed ? (
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                      Nhóm đang chọn:
                    </span>
                    <span className="whitespace-normal break-words text-sm font-medium text-text">
                      {selectedRoleData?.roleName ?? 'Chưa chọn nhóm'}
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                    <h2 className="text-sm font-semibold text-text">Chọn nhóm</h2>
                    <span className="text-xs text-text-muted">
                      {filteredRoles.length} / {roles.length} nhóm
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {!isRolePanelCollapsed && (
            <p className="mt-2 shrink-0 text-xs text-text-muted">
              Quyền sẽ áp dụng cho nhóm đang chọn.
            </p>
          )}

          <div
            id="permission-role-picker-content"
            hidden={isRolePanelCollapsed}
            className={
              isRolePanelCollapsed
                ? ''
                : 'mt-2.5 flex min-h-0 flex-1 flex-col border-t border-border pt-2.5'
            }
          >
            {selectedRoleData && (
              <div className="mb-2 shrink-0 rounded-md border border-border bg-surface-secondary px-3 py-1.5 text-sm text-text-secondary">
                Đang chọn{' '}
                <span className="font-semibold text-text">{selectedRoleData.roleName}</span>
              </div>
            )}

            <form className="flex shrink-0 items-center gap-2" onSubmit={handleRoleSearch}>
              <label htmlFor="permission-role-search" className="relative block min-w-0 flex-1">
                <span className="sr-only">Tìm theo tên nhóm</span>
                <Search
                  size={15}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted"
                />
                <input
                  id="permission-role-search"
                  type="search"
                  value={roleSearchInput}
                  onChange={(event) => setRoleSearchInput(event.target.value)}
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
                    <th className="w-28 px-2 py-2 text-center text-xs font-semibold uppercase tracking-wide text-text-muted">
                      Trạng thái
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {filteredRoles.length > 0 ? (
                    filteredRoles.map((role) => {
                      const isSelected = role.roleId === selectedRole;
                      const roleDescription = role.roleDescription?.trim() || 'Chưa có mô tả';

                      return (
                        <tr
                          key={role.roleId}
                          className={`border-t border-border transition-colors hover:bg-hover ${
                            isSelected ? 'bg-surface-secondary' : ''
                          }`}
                        >
                          <td className="px-3 py-2 text-left text-text">
                            <span className="block truncate text-sm font-medium">
                              {role.roleName}
                            </span>
                            <span
                              className="mt-0.5 block truncate text-xs text-text-muted"
                              title={roleDescription}
                            >
                              {roleDescription}
                            </span>
                          </td>
                          <td className="px-2 py-2 text-center">
                            <button
                              type="button"
                              style={
                                isSelected
                                  ? LIST_BUTTON_STYLES.success
                                  : LIST_BUTTON_STYLES.blueGray
                              }
                              className="
                                inline-flex h-[28.8px] min-w-24 items-center justify-center gap-1 rounded-md
                                px-2.5 text-xs font-medium whitespace-nowrap
                                transition hover:brightness-90
                                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40
                                disabled:cursor-not-allowed disabled:opacity-50
                              "
                              onClick={() => setSelectedRole(role.roleId)}
                              disabled={isLoading}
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
                      <td colSpan={2} className="px-4 py-10 text-center text-sm text-text-muted">
                        {roles.length === 0 ? 'Chưa có nhóm.' : 'Không tìm thấy nhóm phù hợp.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </aside>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div className={styles.matrix}>
            <div className={styles.matrixHeader}>
              <div className={styles.matrixHeaderContent}>
                <div className="min-w-0">
                  <h2 className={styles.matrixTitle}>Ma trận phân quyền</h2>

                  <p className={styles.matrixDescription}>
                    Bật/tắt từng hành động mà nhóm được phép thực hiện trên màn hình.
                  </p>
                </div>

                <div className={styles.actions}>
                  <button
                    type="button"
                    style={LIST_BUTTON_STYLES.warning}
                    className={styles.actionBtn}
                    disabled={isLoading || selectedRole === null}
                    onClick={handleRestorePermissions}
                    title="Khôi phục các quyền đã lưu cho nhóm hiện tại"
                  >
                    <RotateCcw size={14} aria-hidden="true" />
                    Khôi phục
                  </button>

                  <button
                    type="button"
                    style={
                      areAllPermissionsSelected
                        ? LIST_BUTTON_STYLES.danger
                        : LIST_BUTTON_STYLES.success
                    }
                    className={`${styles.actionBtn} ${styles.toggleAllBtn}`}
                    disabled={isLoading || supportedPermissions.length === 0}
                    onClick={() =>
                      handleSetPermissions(supportedPermissions, !areAllPermissionsSelected)
                    }
                  >
                    {areAllPermissionsSelected ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
                  </button>

                  <button
                    type="button"
                    style={LIST_BUTTON_STYLES.primary}
                    className={styles.actionBtn}
                    onClick={handleSave}
                    disabled={isLoading}
                  >
                    <Save size={14} aria-hidden="true" />
                    {isLoading ? 'Đang lưu...' : 'Lưu'}
                  </button>
                </div>
              </div>
            </div>

            <div className={styles.tableFrame}>
              <div className={styles.tableWrapper}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Màn hình / Chức năng</th>

                      {(actions.length > 0
                        ? actions
                        : [
                            { actionId: -1, actionName: 'VIEW' },
                            { actionId: -2, actionName: 'CREATE' },
                            { actionId: -3, actionName: 'UPDATE' },
                            { actionId: -4, actionName: 'DELETE' },
                          ]
                      ).map((action) => (
                        <th key={action.actionId}>{getActionLabel(action.actionName)}</th>
                      ))}

                      <th>Chọn hàng</th>
                    </tr>
                  </thead>

                  <tbody>
                    {isLoading ? (
                      Array.from({ length: 10 }, (_, rowIndex) => (
                        <tr key={`skeleton-${rowIndex}`} aria-hidden="true">
                          <td>
                            <Skeleton
                              inline
                              className={`h-4 ${
                                rowIndex % 3 === 0 ? 'w-48' : rowIndex % 3 === 1 ? 'w-40' : 'w-56'
                              }`}
                            />
                          </td>
                          {Array.from({ length: skeletonActionCount + 1 }, (_, colIndex) => (
                            <td key={colIndex} className={styles.permissionCell}>
                              <Skeleton inline className="h-4 w-4" />
                            </td>
                          ))}
                        </tr>
                      ))
                    ) : apis.length === 0 ? (
                      <tr>
                        <td colSpan={skeletonActionCount + 2} className={styles.emptyState}>
                          Chưa có dữ liệu màn hình phân quyền.
                        </td>
                      </tr>
                    ) : (
                      apis.map((api) => {
                        const rowPermissions = actions
                          .filter((action) =>
                            isActionSupported(api.apiLink, action.actionName.toUpperCase())
                          )
                          .map((action) => ({
                            apiLink: api.apiLink,
                            actionName: action.actionName.toUpperCase(),
                          }));
                        const areAllRowPermissionsSelected =
                          rowPermissions.length > 0 &&
                          rowPermissions.every((permission) =>
                            hasPermission(permission.apiLink, permission.actionName)
                          );
                        const isRowPartiallySelected =
                          !areAllRowPermissionsSelected &&
                          rowPermissions.some((permission) =>
                            hasPermission(permission.apiLink, permission.actionName)
                          );

                        return (
                          <tr key={api.apiId}>
                            <td>
                              <div className={styles.apiName}>{api.apiDescription}</div>
                            </td>

                            {actions.map((action) => {
                              const actionName = action.actionName.toUpperCase();

                              const supported = isActionSupported(api.apiLink, actionName);

                              if (!supported) {
                                return (
                                  <td key={action.actionId} className={styles.permissionCell}>
                                    <span className={styles.notSupported}>-</span>
                                  </td>
                                );
                              }

                              const checked = hasPermission(api.apiLink, actionName);
                              const actionLabel = getActionLabel(action.actionName);

                              return (
                                <td key={action.actionId} className={styles.permissionCell}>
                                  <input
                                    type="checkbox"
                                    className="h-4 w-4 cursor-pointer accent-primary disabled:cursor-not-allowed"
                                    checked={checked}
                                    disabled={isLoading}
                                    aria-label={`${actionLabel} - ${api.apiDescription}`}
                                    onChange={(event) =>
                                      handleSetPermissions(
                                        [{ apiLink: api.apiLink, actionName }],
                                        event.currentTarget.checked
                                      )
                                    }
                                  />
                                </td>
                              );
                            })}

                            <td className={styles.permissionCell}>
                              <input
                                type="checkbox"
                                className="h-4 w-4 cursor-pointer accent-primary disabled:cursor-not-allowed"
                                checked={areAllRowPermissionsSelected}
                                disabled={isLoading || rowPermissions.length === 0}
                                aria-checked={
                                  isRowPartiallySelected ? 'mixed' : areAllRowPermissionsSelected
                                }
                                aria-label={`Chọn tất cả quyền cho ${api.apiDescription}`}
                                ref={(input) => {
                                  if (input) {
                                    input.indeterminate = isRowPartiallySelected;
                                  }
                                }}
                                onChange={(event) =>
                                  handleSetPermissions(rowPermissions, event.currentTarget.checked)
                                }
                              />
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className={styles.matrixFooter}>
              <div className={styles.footerSummary}>
                <span className={styles.footerIcon} aria-hidden="true">
                  <Lock size={14} />
                </span>
                <span className={styles.footerTitle}>Tổng quan quyền:</span>
                <span className={styles.footerCount}>
                  <strong>{enabledPermissions}</strong> / {totalPermissions} quyền được kích hoạt
                </span>
              </div>

              <p className={styles.footerHint}>
                Ô <strong>-</strong> là màn hình không hỗ trợ hành động tương ứng.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
