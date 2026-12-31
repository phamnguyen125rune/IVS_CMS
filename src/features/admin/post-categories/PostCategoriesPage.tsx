'use client';

import { useState } from 'react';

import {
  ListActionBar,
  ListDataGrid,
  ListPage,
  ListPagination,
  ListSearchFilters,
  ListTabs,
  type ListDataGridColumn,
  type ListSearchField,
} from '@/components/admin/list-management';
import { LIST_BUTTON_STYLES } from '@/components/admin/list-management/button-colors';
import { useAdminPageHeader } from '@/components/layout/admin/AdminPageHeaderContext';
import { ConfirmDialog } from '@/components/ui';
import { formatDate } from '@/utils/format';

import PostCategoryDetailModal from './components/PostCategoryDetailModal';
import PostCategoryFormModal from './components/PostCategoryFormModal';
import {
  type PostCategoryRow,
  type PostCategoryTab,
  usePostCategories,
} from './hooks/usePostCategories';

interface PostCategoriesPageProps {
  initialTab?: PostCategoryTab;
}

export default function PostCategoriesPage({ initialTab = 'categories' }: PostCategoriesPageProps) {
  const state = usePostCategories(initialTab);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [searchCollapsed, setSearchCollapsed] = useState(true);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const isCategoryTab = state.activeTab === 'categories';
  const visibleIds = new Set(state.paginatedItems.map((item) => item.id));
  const validSelectedIds = selectedIds.filter((id) => visibleIds.has(id));
  const selectedItems = state.paginatedItems.filter((item) => validSelectedIds.includes(item.id));

  useAdminPageHeader({
    title: 'Quản lý Danh mục bài viết',
    description: isCategoryTab ? 'Danh sách danh mục bài viết' : 'Danh sách thẻ từ khóa bài viết',
  });

  const columns: ListDataGridColumn<PostCategoryRow>[] = [
    {
      key: 'index',
      header: 'STT',
      align: 'center',
      className: 'w-16',
      render: (_item, index) => (
        <span className="font-medium text-text-secondary">{index + 1}</span>
      ),
    },
    {
      key: 'name',
      header: isCategoryTab ? 'Tên danh mục' : 'Tên thẻ',
      align: 'left',
      className: 'min-w-[220px]',
      render: (item) => (
        <span className="block truncate font-medium text-text" title={item.name}>
          {item.name}
        </span>
      ),
    },
    {
      key: 'slug',
      header: 'Đường dẫn (slug)',
      align: 'left',
      className: 'min-w-[180px]',
      render: (item) => (
        <span className="block truncate text-text-muted" title={item.slug}>
          {item.slug || '—'}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Ngày tạo',
      align: 'center',
      className: 'w-44',
      nowrap: true,
      render: (item) => <span className="text-text-secondary">{formatDate(item.createdAt)}</span>,
    },
    {
      key: 'updatedAt',
      header: 'Cập nhật',
      align: 'center',
      className: 'w-44',
      nowrap: true,
      render: (item) => <span className="text-text-secondary">{formatDate(item.updatedAt)}</span>,
    },
  ];

  const filterFields: ListSearchField[] = [
    {
      name: 'name',
      label: isCategoryTab ? 'Tên danh mục bài viết' : 'Tên thẻ từ khóa',
      type: 'text',
      placeholder: isCategoryTab ? 'Nhập tên danh mục...' : 'Nhập tên thẻ...',
    },
    {
      name: 'slug',
      label: 'Đường dẫn (slug)',
      type: 'text',
      placeholder: 'Nhập slug...',
    },
    {
      name: 'fromDate',
      label: 'Từ ngày',
      type: 'date',
      max: state.filterValues.toDate || undefined,
    },
    {
      name: 'toDate',
      label: 'Đến ngày',
      type: 'date',
      min: state.filterValues.fromDate || undefined,
    },
  ];

  function clearSelection() {
    setSelectedIds([]);
  }

  function changeTab(tab: string) {
    clearSelection();
    state.selectTab(tab as PostCategoryTab);
  }

  function togglePageSelection(checked: boolean) {
    setSelectedIds(checked ? state.paginatedItems.map((item) => item.id) : []);
  }

  async function confirmBulkDelete() {
    const result = await state.deleteSelectedItems(validSelectedIds);
    if (!result) return;

    if (state.detailItem && result.succeededIds.includes(state.detailItem.id)) {
      state.closeDetailModal();
    }
    setSelectedIds((current) =>
      current.filter((id) => visibleIds.has(id) && !result.succeededIds.includes(id))
    );
    setBulkDeleteOpen(false);
  }

  return (
    <ListPage>
      <div className="flex w-full justify-end">
        <ListActionBar
          selectedCount={validSelectedIds.length}
          busy={state.saving}
          onCreate={state.openCreateModal}
          onView={() => state.openDetailModal(selectedItems[0])}
          onEdit={() => state.openEditModal(selectedItems[0])}
          onDelete={() => setBulkDeleteOpen(true)}
          canCreate
          canView={selectedItems.length === 1}
          canEdit={isCategoryTab && selectedItems.length === 1}
          canDelete={selectedItems.length > 0}
        />
      </div>

      {state.error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-error-light bg-error-light px-4 py-3 text-sm text-error"
        >
          <span>{state.error}</span>
          <button
            type="button"
            className="shrink-0 font-semibold underline transition-opacity hover:opacity-80"
            onClick={state.load}
          >
            Tải lại
          </button>
        </div>
      )}

      <ListSearchFilters
        fields={filterFields}
        values={state.filterValues}
        tabs={
          <ListTabs
            label="Phân loại danh mục bài viết"
            activeTab={state.activeTab}
            onChange={changeTab}
            tabs={[
              {
                key: 'categories',
                label: 'Danh mục bài viết',
                count: state.categories.length,
              },
              {
                key: 'tags',
                label: 'Thẻ từ khóa',
                count: state.tags.length,
              },
            ]}
          />
        }
        onChange={state.updateFilter}
        onSearch={() => {
          clearSelection();
          state.submitSearch();
        }}
        onReset={() => {
          clearSelection();
          state.resetFilters();
        }}
        collapsed={searchCollapsed}
        onToggleCollapsed={() => setSearchCollapsed((collapsed) => !collapsed)}
        compactFieldName="name"
        compactPlaceholder={isCategoryTab ? 'Tìm kiếm theo tên danh mục' : 'Tìm kiếm theo tên thẻ'}
      />

      <ListDataGrid
        rows={state.paginatedItems}
        columns={columns}
        rowKey={(item) => item.id}
        loading={state.loading}
        emptyText={isCategoryTab ? 'Chưa có danh mục bài viết nào.' : 'Chưa có thẻ từ khóa nào.'}
        startIndex={(state.page - 1) * state.pageSize}
        selectedRowKeys={validSelectedIds}
        minWidth="760px"
        onToggleRow={(rowKey) => {
          const id = Number(rowKey);
          setSelectedIds((current) => {
            const active = current.filter((item) => visibleIds.has(item));
            return active.includes(id) ? active.filter((item) => item !== id) : [...active, id];
          });
        }}
        onTogglePage={togglePageSelection}
      />

      <ListPagination
        totalItems={state.filteredItems.length}
        page={state.page}
        pageSize={state.pageSize}
        totalPages={state.totalPages}
        onPageSizeChange={(nextSize) => {
          clearSelection();
          state.setPageSize(nextSize);
        }}
        onPageChange={(nextPage) => {
          clearSelection();
          state.setPage(nextPage);
        }}
      />

      {state.formOpen && (
        <PostCategoryFormModal
          activeTab={state.activeTab}
          form={state.form}
          editingItem={state.editingItem}
          saving={state.saving}
          onChange={state.updateForm}
          onClose={state.closeFormModal}
          onSubmit={state.submitForm}
        />
      )}

      {state.detailOpen && (
        <PostCategoryDetailModal
          item={state.detailItem}
          loading={state.detailLoading}
          busy={state.saving}
          onClose={state.closeDetailModal}
          onEdit={(target) => {
            state.closeDetailModal();
            state.openEditModal(target);
          }}
          onDelete={(target) => {
            setSelectedIds([target.id]);
            setBulkDeleteOpen(true);
          }}
        />
      )}

      {bulkDeleteOpen && (
        <ConfirmDialog
          open
          onClose={() => setBulkDeleteOpen(false)}
          onConfirm={confirmBulkDelete}
          title={isCategoryTab ? 'Xóa danh mục bài viết' : 'Xóa thẻ từ khóa'}
          message={`Bạn có chắc chắn muốn xóa ${selectedItems.length} ${
            isCategoryTab ? 'danh mục bài viết' : 'thẻ từ khóa'
          } đã chọn?`}
          confirmText="Xác nhận xóa"
          cancelText="Hủy"
          danger
          loading={state.saving}
          buttonSize="compact"
          cancelButtonStyle={LIST_BUTTON_STYLES.secondary}
          confirmButtonStyle={LIST_BUTTON_STYLES.danger}
        />
      )}
    </ListPage>
  );
}
