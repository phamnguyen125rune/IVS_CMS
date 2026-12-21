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

import { usePermissions } from './usePermissions';
import styles from './Permissions.module.css';

export default function PermissionPage() {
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

  return (
    <div className="relative p-6 text-text">
      {/* =================================================
          HEADER
      ================================================== */}

      <div className="mb-6">
        <div>
          <h1 className="font-display text-xl font-bold text-text">Quản lý quyền truy cập</h1>

          <p className="mt-0.5 text-sm text-text-secondary">
            Quản lý quyền View, Create, Update và Delete cho từng role trên các màn hình trong hệ
            thống.
          </p>
        </div>
      </div>

      <div
        className={`grid grid-cols-1 gap-5 ${
          isRolePanelCollapsed
            ? ''
            : 'lg:grid-cols-[minmax(19rem,0.9fr)_minmax(0,2fr)]'
        }`}
      >
        <aside
          className={`min-w-0 self-start rounded-xl border border-border bg-surface ${
            isRolePanelCollapsed ? 'p-3 sm:px-4' : 'p-4 sm:p-5'
          }`}
        >
          <div
            className={`flex ${
              isRolePanelCollapsed
                ? 'items-center justify-between gap-3'
                : 'items-start justify-between gap-3'
            }`}
          >
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <ShieldCheck size={19} />
              </div>

              <div className="min-w-0 flex-1">
                {isRolePanelCollapsed ? (
                  <>
                    <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                      Nhóm đang chọn
                    </p>
                    <p className="whitespace-normal break-words text-sm font-semibold text-text">
                      {selectedRoleData?.roleName ?? 'Chưa chọn role'}
                    </p>
                  </>
                ) : (
                  <>
                    <h2 className="text-lg font-bold text-text">Chọn nhóm nhân sự</h2>
                    <p className="mt-0.5 text-sm text-text-muted">
                      Quyền bên dưới sẽ áp dụng cho nhóm đang chọn.
                    </p>
                    <p className="mt-2 text-xs text-text-muted">
                      {filteredRoles.length} / {roles.length} nhóm
                    </p>
                  </>
                )}
              </div>
            </div>

            <button
              type="button"
              className="
                inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg
                border border-border px-3 py-2 text-xs font-semibold text-text-secondary
                transition-colors hover:bg-hover focus-visible:outline-none
                focus-visible:ring-2 focus-visible:ring-primary/40
              "
              onClick={() => setIsRolePanelCollapsed((collapsed) => !collapsed)}
              aria-expanded={!isRolePanelCollapsed}
              aria-controls="permission-role-picker-content"
              aria-label={isRolePanelCollapsed ? 'Mở rộng danh sách nhóm' : 'Thu gọn danh sách nhóm'}
              title={isRolePanelCollapsed ? 'Mở rộng danh sách nhóm' : 'Thu gọn danh sách nhóm'}
            >
              {isRolePanelCollapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
              <span>{isRolePanelCollapsed ? 'Mở danh sách' : 'Thu gọn'}</span>
            </button>
          </div>

          <div
            id="permission-role-picker-content"
            hidden={isRolePanelCollapsed}
            className="mt-4 border-t border-border pt-4"
          >
            <form className="flex items-center gap-2" onSubmit={handleRoleSearch}>
              <label htmlFor="permission-role-search" className="relative block min-w-0 flex-1">
                <span className="sr-only">Tìm theo tên nhóm nhân sự</span>
                <Search
                  size={16}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
                />
                <input
                  id="permission-role-search"
                  type="search"
                  value={roleSearchInput}
                  onChange={(event) => setRoleSearchInput(event.target.value)}
                  placeholder="Tìm theo tên nhóm..."
                  className="
                    w-full rounded-lg border border-border bg-surface
                    py-2 pl-9 pr-3 text-sm text-text outline-none transition
                    placeholder:text-text-muted focus:border-primary focus:ring-2 focus:ring-primary/20
                  "
                />
              </label>

              <button
                type="submit"
                className="
                  inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg
                  bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground
                  transition-colors hover:bg-primary-hover focus-visible:outline-none
                  focus-visible:ring-2 focus-visible:ring-primary/40
                "
              >
                <Search size={15} aria-hidden="true" />
                Tìm kiếm
              </button>
            </form>

            <p className="mt-3 text-xs text-text-muted">
              Chọn một nhóm để xem và chỉnh sửa quyền.
            </p>

            <div className="mt-3 max-h-80 overflow-auto rounded-lg border border-border">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="sticky top-0 z-10 bg-surface-secondary">
                  <tr>
                    <th className="px-3 py-3 text-xs font-semibold uppercase tracking-wide text-text-muted">
                      Nhóm nhân sự
                    </th>
                    <th className="w-28 px-3 py-3 text-right text-xs font-semibold uppercase tracking-wide text-text-muted">
                      Trạng thái
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {filteredRoles.length > 0 ? (
                    filteredRoles.map((role) => {
                      const isSelected = role.roleId === selectedRole;

                      return (
                        <tr
                          key={role.roleId}
                          className={`border-t border-border/70 transition-colors ${
                            isSelected ? 'bg-primary/5' : 'hover:bg-hover'
                          }`}
                        >
                          <td className="max-w-0 px-3 py-3 font-medium text-text">
                            <span className="block truncate">{role.roleName}</span>
                            <span className="mt-0.5 block text-xs font-normal text-text-muted">
                              #{role.roleId}
                            </span>
                          </td>
                          <td className="px-2 py-3 text-right">
                            <button
                              type="button"
                              className={`
                                inline-flex min-w-20 items-center justify-center gap-1 rounded-md
                                px-2 py-1.5 text-xs font-semibold transition-colors
                                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40
                                disabled:cursor-not-allowed disabled:opacity-60
                                ${
                                  isSelected
                                    ? 'bg-primary/10 text-primary'
                                    : 'text-text-secondary hover:bg-hover'
                                }
                              `}
                              onClick={() => setSelectedRole(role.roleId)}
                              disabled={isLoading}
                              aria-pressed={isSelected}
                            >
                              {isSelected && <Check size={14} aria-hidden="true" />}
                              {isSelected ? 'Đang chọn' : 'Chọn'}
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={2} className="px-3 py-8 text-center text-sm text-text-muted">
                        {roles.length === 0
                          ? 'Chưa có nhóm nhân sự.'
                          : 'Không tìm thấy nhóm phù hợp.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {selectedRoleData && (
              <p className="mt-3 text-sm text-text-secondary">
                Đang chọn <span className="font-semibold">{selectedRoleData.roleName}</span>
              </p>
            )}
          </div>
        </aside>

        <div className="min-w-0">
          {/* =================================================
              PERMISSION MATRIX
          ================================================== */}

          <div className={styles.matrix}>
            <div className={styles.matrixHeader}>
              <div className={styles.matrixHeaderContent}>
                <div>
                  <h2 className={styles.matrixTitle}>Ma trận phân quyền</h2>

                  <p className={styles.matrixDescription}>
                    Bật/tắt từng Action mà role được phép thực hiện trên API.
                  </p>
                </div>

                <div className={styles.actions}>
                  <button
                    type="button"
                    className={styles.resetBtn}
                    disabled={isLoading || selectedRole === null}
                    onClick={handleRestorePermissions}
                    title="Khôi phục các quyền đã lưu cho role hiện tại"
                  >
                    <RotateCcw size={15} />
                    Khôi phục
                  </button>

                  <button
                    type="button"
                    className={styles.resetBtn}
                    disabled={isLoading || supportedPermissions.length === 0}
                    onClick={() =>
                      handleSetPermissions(supportedPermissions, !areAllPermissionsSelected)
                    }
                  >
                    {areAllPermissionsSelected ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
                  </button>

                  <button
                    type="button"
                    className={styles.saveBtn}
                    onClick={handleSave}
                    disabled={isLoading}
                  >
                    <Save size={15} />

                    {isLoading ? 'Đang lưu...' : 'Lưu'}
                  </button>
                </div>
              </div>
            </div>

            {isLoading ? (
              <div className={styles.loading}>Đang tải dữ liệu phân quyền...</div>
            ) : (
              <div className={styles.tableWrapper}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Chức năng / Màn hình</th>

                      {actions.map((action) => (
                        <th key={action.actionId}>{action.actionName}</th>
                      ))}

                      <th>Chọn hàng</th>
                    </tr>
                  </thead>

                  <tbody>
                    {apis.map((api) => {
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

                            return (
                              <td key={action.actionId} className={styles.permissionCell}>
                                <input
                                  type="checkbox"
                                  className="size-4 cursor-pointer accent-primary disabled:cursor-not-allowed"
                                  checked={checked}
                                  disabled={isLoading}
                                  aria-label={`${action.actionName} - ${api.apiDescription}`}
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
                              className="size-4 cursor-pointer accent-primary disabled:cursor-not-allowed"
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
                                handleSetPermissions(
                                  rowPermissions,
                                  event.currentTarget.checked
                                )
                              }
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* =================================================
              NOTE
          ================================================== */}

          <div className={`${styles.note} mt-5`}>
            <div className={styles.noteIcon}>
              <Lock size={17} />
            </div>

            <div>
              <div className={styles.black}>Tổng quan quyền</div>

              <p className={styles.noteText}>
                Role hiện tại đang có <strong>{enabledPermissions}</strong> / {totalPermissions}{' '}
                quyền được kích hoạt. Những ô có dấu <strong>-</strong> nghĩa là API đó không hỗ trợ
                Action tương ứng trong hệ thống.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
