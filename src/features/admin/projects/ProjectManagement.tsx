'use client';

import { useState } from 'react';
import { ExternalLink, Star } from 'lucide-react';
import {
  ListActionBar,
  ListDataGrid,
  ListPage,
  ListPagination,
  ListSearchFilters,
  ListTabs,
  type ListDataGridColumn,
  type ListExtraAction,
  type ListSearchField,
} from '@/components/admin/list-management';
import { LIST_BUTTON_STYLES } from '@/components/admin/list-management/button-colors';
import { useAdminPageHeader } from '@/components/layout/admin/AdminPageHeaderContext';
import { useLocalizedNavigate as useNavigate } from '@/components/navigation/LocalizedLink';
import { Badge, ConfirmDialog, useToast } from '@/components/ui';
import type { ProjectCategoryRecord, ProjectRecord } from '@/types/project.type';
import ProjectCategoryFormModal from './components/ProjectCategoryFormModal';
import ProjectCreateModal from './components/ProjectCreateModal';
import { type ProjectManagementTab, useProjectList } from './hooks/useProjectList';
import { useProjectPermissions } from './hooks/useProjectPermissions';

export default function ProjectManagement() {
  const navigate = useNavigate();
  const toast = useToast();
  const { perms, permsLoaded } = useProjectPermissions();
  const list = useProjectList(perms, permsLoaded);

  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [searchCollapsed, setSearchCollapsed] = useState(true);
  const [createProjectOpen, setCreateProjectOpen] = useState(false);
  const [categoryFormOpen, setCategoryFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<ProjectCategoryRecord | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const isProjectsTab = list.activeTab === 'projects';

  useAdminPageHeader({
    title: 'Quản lý Dự án',
    description: isProjectsTab ? 'Danh sách dự án' : 'Danh sách lĩnh vực dự án',
  });

  const visibleProjectIds = new Set(list.projects.map((item) => item.projectId));
  const visibleCategoryIds = new Set(list.paginatedCategories.map((item) => item.categoryId));
  const visibleIds = isProjectsTab ? visibleProjectIds : visibleCategoryIds;
  const validSelectedIds = selectedIds.filter((id) => visibleIds.has(id));

  const selectedProjects = list.projects.filter((item) =>
    validSelectedIds.includes(item.projectId)
  );
  const selectedCategories = list.paginatedCategories.filter((item) =>
    validSelectedIds.includes(item.categoryId)
  );

  function clearSelection() {
    setSelectedIds([]);
  }

  function handleTabChange(nextTab: string) {
    clearSelection();
    list.setActiveTab(nextTab as ProjectManagementTab);
  }

  function handleToggleRow(rowKey: string | number) {
    const id = Number(rowKey);
    setSelectedIds((current) => {
      const active = current.filter((item) => visibleIds.has(item));
      return active.includes(id) ? active.filter((item) => item !== id) : [...active, id];
    });
  }

  function handleTogglePage(checked: boolean) {
    if (isProjectsTab) {
      setSelectedIds(checked ? list.projects.map((item) => item.projectId) : []);
    } else {
      setSelectedIds(checked ? list.paginatedCategories.map((item) => item.categoryId) : []);
    }
  }

  function handleOpenPublicPage() {
    if (selectedProjects.length !== 1) {
      toast.warning('Vui lòng chọn đúng một dự án để xem trang công khai.');
      return;
    }
    const target = selectedProjects[0];
    const url = `/du-an/${target.slug || target.projectId}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  async function confirmBulkDelete() {
    const result = isProjectsTab
      ? await list.deleteSelectedProjects(validSelectedIds)
      : await list.deleteSelectedCategories(validSelectedIds);
    if (!result) return;

    setSelectedIds((current) =>
      current.filter((id) => visibleIds.has(id) && !result.succeededIds.includes(id))
    );
    setBulkDeleteOpen(false);
  }

  const projectColumns: ListDataGridColumn<ProjectRecord>[] = [
    {
      key: 'index',
      header: 'STT',
      align: 'center',
      className: 'w-14',
      render: (_item, index) => (
        <span className="font-medium text-text-secondary">{index + 1}</span>
      ),
    },
    {
      key: 'title',
      header: 'Dự án',
      align: 'left',
      className: 'min-w-[240px]',
      render: (project) => (
        <div className="min-w-0">
          <div className="truncate font-semibold text-text" title={project.title}>
            {project.title}
          </div>
          <div className="mt-0.5 truncate text-xs text-text-muted">
            {project.clientName || '—'} · /{project.slug}
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Lĩnh vực',
      align: 'left',
      className: 'w-[18%] min-w-[130px]',
      render: (project) => (
        <span className="block truncate text-text-secondary">{project.category}</span>
      ),
    },
    {
      key: 'year',
      header: 'Năm',
      align: 'center',
      className: 'w-20',
      nowrap: true,
      render: (project) => (
        <span className="text-xs text-text-secondary">{project.year || '—'}</span>
      ),
    },
    {
      key: 'featured',
      header: 'Nổi bật',
      align: 'center',
      className: 'w-20',
      render: (project) => (
        <span
          title={project.isFeatured ? 'Nổi bật' : 'Thường'}
          className={`inline-flex rounded-lg p-1 ${
            project.isFeatured ? 'text-warning' : 'text-text-muted/40'
          }`}
        >
          <Star size={16} fill={project.isFeatured ? 'currentColor' : 'none'} aria-hidden="true" />
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Hiển thị',
      align: 'center',
      className: 'w-28',
      nowrap: true,
      render: (project) => (
        <Badge variant={project.isActive ? 'success' : 'default'}>
          {project.isActive ? 'Hiển thị' : 'Đang ẩn'}
        </Badge>
      ),
    },
  ];

  const categoryColumns: ListDataGridColumn<ProjectCategoryRecord>[] = [
    {
      key: 'index',
      header: 'STT',
      align: 'center',
      className: 'w-14',
      render: (_item, index) => (
        <span className="font-medium text-text-secondary">{index + 1}</span>
      ),
    },
    {
      key: 'categoryName',
      header: 'Tên lĩnh vực',
      align: 'left',
      className: 'min-w-[200px]',
      render: (cat) => (
        <span className="block truncate font-medium text-text" title={cat.categoryName}>
          {cat.categoryName}
        </span>
      ),
    },
    {
      key: 'slug',
      header: 'Slug',
      align: 'left',
      className: 'min-w-[160px]',
      render: (cat) => (
        <span className="block truncate font-mono text-xs text-text-muted" title={cat.slug}>
          {cat.slug}
        </span>
      ),
    },
    {
      key: 'projectCount',
      header: 'Dự án',
      align: 'center',
      className: 'w-24',
      nowrap: true,
      render: (cat) => (
        <span className="tabular-nums text-xs text-text-secondary">{cat.projectCount ?? 0}</span>
      ),
    },
    {
      key: 'displayOrder',
      header: 'Thứ tự',
      align: 'center',
      className: 'w-24',
      nowrap: true,
      render: (cat) => (
        <span className="font-mono tabular-nums text-xs text-text-secondary">
          {cat.displayOrder}
        </span>
      ),
    },
    {
      key: 'isActive',
      header: 'Hiển thị',
      align: 'center',
      className: 'w-28',
      nowrap: true,
      render: (cat) => (
        <Badge variant={cat.isActive ? 'success' : 'default'}>
          {cat.isActive ? 'Hiển thị' : 'Đang ẩn'}
        </Badge>
      ),
    },
  ];

  const projectFilterFields: ListSearchField[] = [
    { name: 'search', label: 'Từ khóa', type: 'text', placeholder: 'Tìm kiếm dự án...' },
    {
      name: 'category',
      label: 'Lĩnh vực',
      type: 'select',
      options: [
        { value: 'ALL', label: 'Tất cả lĩnh vực' },
        ...list.categoryOptions.map((c) => ({ value: c, label: c })),
      ],
    },
    {
      name: 'status',
      label: 'Trạng thái',
      type: 'select',
      options: [
        { value: 'ALL', label: 'Tất cả trạng thái' },
        { value: 'ACTIVE', label: 'Đang hiển thị' },
        { value: 'INACTIVE', label: 'Đang ẩn' },
      ],
    },
    {
      name: 'featured',
      label: 'Mức độ',
      type: 'select',
      options: [
        { value: 'ALL', label: 'Tất cả mức độ' },
        { value: 'FEATURED', label: 'Nổi bật' },
        { value: 'NORMAL', label: 'Thường' },
      ],
    },
  ];

  const categoryFilterFields: ListSearchField[] = [
    { name: 'name', label: 'Tên lĩnh vực', type: 'text', placeholder: 'Nhập tên lĩnh vực...' },
    { name: 'slug', label: 'Slug', type: 'text', placeholder: 'Nhập slug...' },
    {
      name: 'status',
      label: 'Trạng thái',
      type: 'select',
      options: [
        { value: 'ALL', label: 'Tất cả trạng thái' },
        { value: 'ACTIVE', label: 'Đang hiển thị' },
        { value: 'INACTIVE', label: 'Đang ẩn' },
      ],
    },
  ];

  const extraActions: ListExtraAction[] = isProjectsTab
    ? [
        {
          key: 'open-public',
          label: 'Xem công khai',
          icon: ExternalLink,
          onClick: handleOpenPublicPage,
          variant: 'primary',
          style: LIST_BUTTON_STYLES.info,
        },
      ]
    : [];

  if (permsLoaded && !perms.view) {
    return (
      <ListPage>
        <div
          role="alert"
          className="rounded-md border border-border bg-surface p-6 text-sm text-text-secondary"
        >
          Bạn không có quyền truy cập trang Quản lý Dự án.
        </div>
      </ListPage>
    );
  }

  const usedProjectsInSelectedCategories = selectedCategories.reduce(
    (sum, cat) => sum + (cat.projectCount ?? 0),
    0
  );

  return (
    <ListPage>
      <div className="flex w-full justify-end">
        <ListActionBar
          selectedCount={validSelectedIds.length}
          onCreate={() => {
            if (isProjectsTab) {
              setCreateProjectOpen(true);
            } else {
              setEditingCategory(null);
              setCategoryFormOpen(true);
            }
          }}
          onView={
            isProjectsTab
              ? () => navigate(`/admin/du-an/${selectedProjects[0].projectId}`)
              : undefined
          }
          onEdit={() => {
            if (isProjectsTab) {
              navigate(`/admin/du-an/${selectedProjects[0].projectId}`);
            } else {
              setEditingCategory(selectedCategories[0]);
              setCategoryFormOpen(true);
            }
          }}
          onDelete={() => setBulkDeleteOpen(true)}
          canCreate={perms.create}
          canView={isProjectsTab && perms.view && selectedProjects.length === 1}
          canEdit={
            perms.update &&
            (isProjectsTab ? selectedProjects.length === 1 : selectedCategories.length === 1)
          }
          canDelete={perms.delete && validSelectedIds.length > 0}
          extraActions={extraActions}
        />
      </div>

      <ListSearchFilters
        fields={isProjectsTab ? projectFilterFields : categoryFilterFields}
        values={isProjectsTab ? list.projectFilterValues : list.categoryFilterValues}
        tabs={
          <ListTabs
            label="Phân loại quản lý dự án"
            activeTab={list.activeTab}
            onChange={handleTabChange}
            tabs={[
              { key: 'projects', label: 'Dự án', count: list.totalCount },
              { key: 'categories', label: 'Lĩnh vực', count: list.categoryRecords.length },
            ]}
          />
        }
        onChange={isProjectsTab ? list.updateProjectFilter : list.updateCategoryFilter}
        onSearch={() => {
          clearSelection();
          if (isProjectsTab) list.submitProjectSearch();
          else list.submitCategorySearch();
        }}
        onReset={() => {
          clearSelection();
          if (isProjectsTab) list.resetProjectFilters();
          else list.resetCategoryFilters();
        }}
        collapsed={searchCollapsed}
        onToggleCollapsed={() => setSearchCollapsed((collapsed) => !collapsed)}
        compactFieldName={isProjectsTab ? 'search' : 'name'}
        compactPlaceholder={isProjectsTab ? 'Tìm kiếm dự án...' : 'Tìm kiếm lĩnh vực...'}
      />

      {isProjectsTab ? (
        <>
          <ListDataGrid
            rows={list.projects}
            columns={projectColumns}
            rowKey={(project) => project.projectId}
            loading={list.loading}
            emptyText="Không có dự án nào."
            startIndex={(list.page - 1) * list.pageSize}
            selectedRowKeys={validSelectedIds}
            minWidth="860px"
            onToggleRow={handleToggleRow}
            onTogglePage={handleTogglePage}
          />

          <ListPagination
            totalItems={list.totalCount}
            page={list.page}
            pageSize={list.pageSize}
            totalPages={list.totalPages}
            onPageSizeChange={(nextSize) => {
              clearSelection();
              list.setPageSize(nextSize);
            }}
            onPageChange={(nextPage) => {
              clearSelection();
              list.setPage(nextPage);
            }}
          />
        </>
      ) : (
        <>
          <ListDataGrid
            rows={list.paginatedCategories}
            columns={categoryColumns}
            rowKey={(cat) => cat.categoryId}
            loading={list.loading}
            emptyText="Chưa có lĩnh vực nào."
            startIndex={(list.categoryPage - 1) * list.categoryPageSize}
            selectedRowKeys={validSelectedIds}
            minWidth="760px"
            onToggleRow={handleToggleRow}
            onTogglePage={handleTogglePage}
          />

          <ListPagination
            totalItems={list.filteredCategories.length}
            page={list.categoryPage}
            pageSize={list.categoryPageSize}
            totalPages={list.categoryTotalPages}
            onPageSizeChange={(nextSize) => {
              clearSelection();
              list.setCategoryPageSize(nextSize);
            }}
            onPageChange={(nextPage) => {
              clearSelection();
              list.setCategoryPage(nextPage);
            }}
          />
        </>
      )}

      <ProjectCreateModal
        open={createProjectOpen}
        onClose={() => setCreateProjectOpen(false)}
        categoryRecords={list.categoryRecords}
        onCreated={(projectId) => {
          setCreateProjectOpen(false);
          if (projectId) {
            navigate(`/admin/du-an/${projectId}`);
          } else {
            void list.fetchData();
          }
        }}
      />

      {categoryFormOpen && (
        <ProjectCategoryFormModal
          key={editingCategory?.categoryId ?? 'new'}
          open
          editingCategory={editingCategory}
          totalCategories={list.categoryRecords.length}
          busy={list.busy}
          onClose={() => {
            setCategoryFormOpen(false);
            setEditingCategory(null);
          }}
          onSubmit={list.saveCategory}
        />
      )}

      {bulkDeleteOpen && (
        <ConfirmDialog
          open
          onClose={() => setBulkDeleteOpen(false)}
          onConfirm={confirmBulkDelete}
          loading={list.busy}
          danger
          title={isProjectsTab ? 'Xóa dự án' : 'Xóa lĩnh vực'}
          confirmText="Xác nhận xóa"
          cancelText="Hủy"
          buttonSize="compact"
          cancelButtonStyle={LIST_BUTTON_STYLES.secondary}
          confirmButtonStyle={LIST_BUTTON_STYLES.danger}
        >
          <p>
            Bạn có chắc muốn xóa{' '}
            <strong>
              {validSelectedIds.length} {isProjectsTab ? 'dự án' : 'lĩnh vực'}
            </strong>{' '}
            đã chọn?
          </p>
          {!isProjectsTab && usedProjectsInSelectedCategories > 0 && (
            <p className="mt-1 text-error">
              Có {usedProjectsInSelectedCategories} dự án đang sử dụng các lĩnh vực đã chọn.
            </p>
          )}
        </ConfirmDialog>
      )}
    </ListPage>
  );
}
