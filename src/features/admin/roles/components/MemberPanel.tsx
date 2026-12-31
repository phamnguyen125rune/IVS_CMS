'use client';

import { FormEvent, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, RefreshCw, Save, Search, Trash2, UserPlus } from 'lucide-react';

import { RolePermissions, RoleUser2 } from '@/types';

import styles from '../Role.module.css';

const PAGE_SIZE_OPTIONS = [5, 10, 20];

interface MemberPanelProps {
  role: RolePermissions;
  members: RoleUser2[];
  currentUserId: number | null;
  saving: boolean;
  hasChanged: boolean;
  onAddMember: () => void;
  onSave: () => void;
  onReset: () => void;
  onRemoveMember: (userId: number) => void;
}

export default function MemberPanel({
  role,
  members,
  currentUserId,
  saving,
  hasChanged,
  onAddMember,
  onSave,
  onReset,
  onRemoveMember,
}: MemberPanelProps) {
  const [searchKeyword, setSearchKeyword] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);

  const filteredMembers = useMemo(() => {
    const keyword = appliedSearch.trim().toLowerCase();

    if (!keyword) {
      return members;
    }

    return members.filter((member) => {
      return (
        member.employeeCode?.toLowerCase().includes(keyword) ||
        member.fullName?.toLowerCase().includes(keyword) ||
        member.email?.toLowerCase().includes(keyword)
      );
    });
  }, [members, appliedSearch]);

  const totalPages = Math.max(1, Math.ceil(filteredMembers.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const pagedMembers = filteredMembers.slice(startIndex, startIndex + pageSize);
  const rangeStart = filteredMembers.length === 0 ? 0 : startIndex + 1;
  const rangeEnd = Math.min(startIndex + pageSize, filteredMembers.length);
  const showActions = role.roleId !== 0 && role.roleName !== 'Customer';

  function applySearch(event?: FormEvent) {
    event?.preventDefault();
    setAppliedSearch(searchKeyword);
    setPage(1);
  }

  return (
    <section className={styles.memberPanel}>
      {/* HEADER */}
      <div className={styles.memberPanelHeader}>
        <div>
          <div className={styles.memberLabel}>Thành viên của nhóm</div>

          <h2 className={styles.memberTitle}>{role.roleName}</h2>

          <p className={styles.memberDescription}>
            Hiện có {members.length} thành viên trong nhóm.
          </p>
        </div>

        <div className={styles.actions}>
          {showActions && (
            <>
              {showActions && (
                <button type="button" className={styles.addMemberHeaderBtn} onClick={onAddMember}>
                  <UserPlus size={16} />
                  Thêm thành viên
                </button>
              )}

              <button type="button" onClick={onReset} disabled={saving} className={styles.resetBtn}>
                <RefreshCw size={16} />
                Hoàn tác
              </button>

              <button
                type="button"
                onClick={onSave}
                disabled={!hasChanged || saving}
                className={styles.saveBtn}
              >
                <Save size={16} />
                {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
            </>
          )}
        </div>
      </div>

      {/* SEARCH */}
      <form className={styles.searchSection} onSubmit={applySearch}>
        <div className={styles.searchInputWrapper}>
          <Search size={18} className={styles.searchIcon} />

          <input
            type="text"
            className={styles.searchInput}
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            placeholder="Nhập mã nhân viên, họ tên hoặc email..."
          />
        </div>

        <button type="submit" className={styles.searchBtn}>
          <Search size={16} />
          Tìm kiếm
        </button>
      </form>

      {/* GRID DATA */}
      <div className={styles.tableWrapper}>
        <table className={`${styles.table} ${styles.membersTable}`}>
          <thead>
            <tr>
              <th className={styles.sttCol}>STT</th>
              <th>Employee ID</th>
              <th>Họ và tên</th>
              <th>Email</th>
              {showActions && <th>Thao tác</th>}
            </tr>
          </thead>

          <tbody>
            {pagedMembers.length > 0 ? (
              pagedMembers.map((user, index) => (
                <tr key={user.userId}>
                  <td className={styles.sttCol}>{startIndex + index + 1}</td>

                  <td>{user.employeeCode}</td>

                  <td>
                    <div className={styles.userName}>{user.fullName}</div>
                  </td>

                  <td>{user.email}</td>

                  {showActions && (
                    <td>
                      {user.userId !== currentUserId && (
                        <button
                          type="button"
                          className={styles.removeMemberBtn}
                          onClick={() => onRemoveMember(user.userId)}
                        >
                          <Trash2 size={15} />
                          Bỏ khỏi nhóm
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={showActions ? 5 : 4} className={styles.emptyCell}>
                  không tồn tại nhân viên.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* PAGINATION */}
      <div className={styles.memberPagination}>
        <label className={styles.pageSizeLabel}>
          <span>Số dòng/trang:</span>

          <select
            className={styles.pageSizeSelect}
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
          >
            {PAGE_SIZE_OPTIONS.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>

        <span className={styles.pageRange}>
          {rangeStart} - {rangeEnd} của {filteredMembers.length}
        </span>

        <div className={styles.pageButtons}>
          <button
            type="button"
            className={styles.pageBtn}
            onClick={() => setPage(Math.max(1, currentPage - 1))}
            disabled={currentPage <= 1}
            aria-label="Trang trước"
            title="Trang trước"
          >
            <ChevronLeft size={16} />
          </button>

          <span className={styles.pageNumber}>
            {currentPage} / {totalPages}
          </span>

          <button
            type="button"
            className={styles.pageBtn}
            onClick={() => setPage(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage >= totalPages}
            aria-label="Trang sau"
            title="Trang sau"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </section>
  );
}
