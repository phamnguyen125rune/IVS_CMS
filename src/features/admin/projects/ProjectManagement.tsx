'use client';

import { useState } from 'react';
import { FolderPlus, Plus, Search } from 'lucide-react';
import { useLocalizedNavigate as useNavigate } from '@/components/navigation/LocalizedLink';
import { Button, ConfirmDialog, Select } from '@/components/ui';
import CategoryManagerModal from './components/CategoryManagerModal';
import ProjectCreateModal from './components/ProjectCreateModal';
import ProjectTable from './components/ProjectTable';
import {
  useProjectList,
  type ProjectFeaturedFilter,
  type ProjectStatusFilter,
} from './hooks/useProjectList';
import { useProjectPermissions } from './hooks/useProjectPermissions';
import type { ProjectRecord } from '@/types/project.type';

export default function ProjectManagement() {
  const navigate = useNavigate();
  const { perms, permsLoaded } = useProjectPermissions();
  const list = useProjectList(perms, permsLoaded);

  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ProjectRecord | null>(null);

  if (permsLoaded && !perms.view) {
    return (
      <div className="p-6">
        <div
          role="alert"
          className="rounded-2xl border border-border bg-surface p-6 text-sm text-text-secondary"
        >
          Bạn không có quyền truy cập trang Quản lý Dự án.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold text-text">Quản lý Dự án</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setCategoryModalOpen(true)}>
            <FolderPlus size={15} /> Quản lý lĩnh vực
          </Button>
          {perms.create && (
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus size={15} /> Thêm dự án
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-border bg-surface p-4 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            value={list.search}
            onChange={(e) => {
              list.setSearch(e.target.value);
              list.setPage(1);
            }}
            placeholder="Tìm kiếm dự án..."
            className="w-full rounded-xl border border-border bg-surface py-2 pl-9 pr-3 text-sm text-text outline-none focus:border-primary"
          />
        </div>
        <div className="md:col-span-3">
          <Select
            value={list.categoryFilter}
            onChange={(e) => {
              list.setCategoryFilter(e.target.value);
              list.setPage(1);
            }}
            options={[
              { value: 'ALL', label: 'Tất cả lĩnh vực' },
              ...list.categoryOptions.map((c) => ({ value: c, label: c })),
            ]}
          />
        </div>
        <div className="md:col-span-2">
          <Select
            value={list.statusFilter}
            onChange={(e) => {
              list.setStatusFilter(e.target.value as ProjectStatusFilter);
              list.setPage(1);
            }}
            options={[
              { value: 'ALL', label: 'Tất cả trạng thái' },
              { value: 'ACTIVE', label: 'Đang hiển thị' },
              { value: 'INACTIVE', label: 'Đang ẩn' },
            ]}
          />
        </div>
        <div className="md:col-span-2">
          <Select
            value={list.featuredFilter}
            onChange={(e) => {
              list.setFeaturedFilter(e.target.value as ProjectFeaturedFilter);
              list.setPage(1);
            }}
            options={[
              { value: 'ALL', label: 'Tất cả mức độ' },
              { value: 'FEATURED', label: 'Nổi bật' },
              { value: 'NORMAL', label: 'Thường' },
            ]}
          />
        </div>
      </div>

      {/* Table */}
      <ProjectTable
        projects={list.projects}
        loading={list.loading}
        canUpdate={perms.update}
        canDelete={perms.delete}
        page={list.page}
        totalPages={list.totalPages}
        totalCount={list.totalCount}
        onPageChange={list.setPage}
        onDelete={setDeleteTarget}
      />

      {/* Modals */}
      <ProjectCreateModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        categoryRecords={list.categoryRecords}
        onCreated={(projectId) => {
          setCreateOpen(false);
          if (projectId) {
            navigate(`/admin/du-an/${projectId}`);
          } else {
            void list.fetchData();
          }
        }}
      />

      <CategoryManagerModal
        open={categoryModalOpen}
        onClose={() => setCategoryModalOpen(false)}
        canCreate={perms.create}
        canUpdate={perms.update}
        canDelete={perms.delete}
        onChanged={() => void list.fetchData()}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          const ok = await list.deleteProject(deleteTarget);
          if (ok) setDeleteTarget(null);
        }}
        loading={list.busy}
        danger
        title="Xóa dự án?"
        confirmText="Xóa"
      >
        <p>
          Bạn có chắc muốn xóa dự án <strong>{deleteTarget?.title}</strong>?
        </p>
      </ConfirmDialog>
    </div>
  );
}
