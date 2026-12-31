'use client';

import { ArrowDown, ArrowUp, Eye, EyeOff } from 'lucide-react';

import '@/features/admin/collaborators/styles/Collaborator.css';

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
import { ConfirmDialog } from '@/components/ui';

import type { Collaborator } from '@/types/collaborator.type';

import CollaboratorMediaModal from './components/CollaboratorMediaModal';
import CollaboratorModal from './components/CollaboratorModal';
import CollaboratorPreview from './components/CollaboratorPreview';
import { useCollaborator } from './hooks/useCollaborator';

export default function CollaboratorPage() {
  const {
    collaborators,
    form,
    setForm,
    editingId,
    viewMode,

    settings,
    updateSettings,
    saveSettings,
    settingsSaving,

    isListView,

    filterValues,
    setFilterValues,
    appliedFilters,
    setAppliedFilters,
    searchCollapsed,
    setSearchCollapsed,

    page,
    setPage,
    pageSize,
    setPageSize,
    totalPages,
    filteredCollaborators,
    paginatedCollaborators,

    validSelectedIds,
    selectedItems,
    clearSelection,
    handleViewModeChange,
    togglePageSelection,
    handleToggleRow,

    mediaPage,
    mediaPageSize,
    mediaTotal,
    mediaTotalPages,
    mediaLoading,
    mediaList,
    handleMediaPageChange,
    handleMediaPageSizeChange,
    openMediaModal,
    closeMediaModal,
    selectMedia,

    showModal,
    showMediaModal,
    bulkDeleteOpen,
    setBulkDeleteOpen,
    openCreateModal,
    openEditModal,
    closeModal,

    loading,
    saving,
    fileInputRef,

    handleFileSelect,
    handleSubmit,
    confirmBulkDelete,
    handleBulkVisibility,
    handleMove,
  } = useCollaborator();

  useAdminPageHeader({
    title: 'Quản lý Đối tác',
    description: isListView
      ? 'Danh sách đối tác và cộng tác viên'
      : 'Review giao diện hiển thị đối tác ở trang khách hàng',
  });

  // =====================================================
  // TABLE COLUMNS
  // =====================================================

  const columns: ListDataGridColumn<Collaborator>[] = [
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
      key: 'image',
      header: 'Hình ảnh',
      align: 'center',
      className: 'w-28',
      render: (item) => (
        <div className="mx-auto flex h-12 w-20 items-center justify-center overflow-hidden rounded-lg border border-border bg-surface-tertiary p-1">
          {item.companyImage ? (
            <img
              src={item.companyImage}
              alt={item.collabName}
              className="max-h-full max-w-full object-contain"
            />
          ) : (
            <span className="text-xs text-text-muted">No image</span>
          )}
        </div>
      ),
    },
    {
      key: 'name',
      header: 'Tên đối tác',
      align: 'left',
      className: 'min-w-[220px]',
      render: (item) => (
        <div className="min-w-0">
          <div className="truncate font-medium text-text" title={item.collabName}>
            {item.collabName}
          </div>

          {item.description && (
            <div className="mt-0.5 truncate text-xs text-text-muted" title={item.description}>
              {item.description}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'position',
      header: 'Thứ tự',
      align: 'center',
      className: 'w-24',
      nowrap: true,
      render: (item) => <span className="tabular-nums text-text-secondary">{item.position}</span>,
    },
    {
      key: 'visible',
      header: 'Hiển thị',
      align: 'center',
      className: 'w-28',
      nowrap: true,
      render: (item) => (
        <span className="text-text-secondary">{item.visible ? 'Hiển thị' : 'Đang ẩn'}</span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Ngày tạo',
      align: 'center',
      className: 'w-32',
      nowrap: true,
      render: (item) => (
        <span className="text-text-secondary">
          {item.createdAt ? new Date(item.createdAt).toLocaleDateString('vi-VN') : '-'}
        </span>
      ),
    },
  ];

  // =====================================================
  // SEARCH FILTERS
  // =====================================================

  const filterFields: ListSearchField[] = [
    {
      name: 'name',
      label: 'Tên đối tác',
      type: 'text',
      placeholder: 'Tìm kiếm theo tên đối tác...',
    },
    {
      name: 'visibility',
      label: 'Trạng thái',
      type: 'select',
      options: [
        { value: 'ALL', label: 'Tất cả trạng thái' },
        { value: 'VISIBLE', label: 'Đang hiển thị' },
        { value: 'HIDDEN', label: 'Đang ẩn' },
      ],
    },
  ];

  // =====================================================
  // EXTRA ACTIONS
  // =====================================================

  const extraActions: ListExtraAction[] = [
    {
      key: 'show',
      label: 'Hiện',
      icon: Eye,
      onClick: () => void handleBulkVisibility(true),
      variant: 'primary',
      style: LIST_BUTTON_STYLES.success,
    },
    {
      key: 'hide',
      label: 'Ẩn',
      icon: EyeOff,
      onClick: () => void handleBulkVisibility(false),
      variant: 'primary',
      style: LIST_BUTTON_STYLES.warningLight,
    },
    {
      key: 'move-up',
      label: 'Lên',
      icon: ArrowUp,
      onClick: () => void handleMove('up'),
      variant: 'primary',
      style: LIST_BUTTON_STYLES.aqua,
    },
    {
      key: 'move-down',
      label: 'Xuống',
      icon: ArrowDown,
      onClick: () => void handleMove('down'),
      variant: 'primary',
      style: LIST_BUTTON_STYLES.blueGray,
    },
  ];

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <ListPage>
      <div className="flex w-full justify-end">
        <ListActionBar
          selectedCount={isListView ? validSelectedIds.length : 0}
          onCreate={openCreateModal}
          onEdit={() => {
            if (selectedItems.length === 1) {
              openEditModal(selectedItems[0]);
            }
          }}
          onDelete={() => setBulkDeleteOpen(true)}
          canCreate
          canEdit={isListView && selectedItems.length === 1}
          canDelete={isListView && validSelectedIds.length > 0}
          extraActions={extraActions}
        />
      </div>

      <ListSearchFilters
        fields={filterFields}
        values={filterValues}
        tabs={
          <ListTabs
            label="Chế độ xem đối tác"
            activeTab={viewMode}
            onChange={handleViewModeChange}
            tabs={[
              {
                key: 'list',
                label: 'Danh sách',
                count: collaborators.length,
              },
              {
                key: 'grid',
                label: 'Dạng lưới',
              },
            ]}
          />
        }
        onChange={(name, value) =>
          setFilterValues((current) => ({
            ...current,
            [name]: value,
          }))
        }
        onSearch={() => {
          clearSelection();
          setAppliedFilters({ ...filterValues });
          setPage(1);
        }}
        onReset={() => {
          clearSelection();

          const emptyFilters = {
            name: '',
            visibility: 'ALL',
          };

          setFilterValues(emptyFilters);
          setAppliedFilters(emptyFilters);
          setPage(1);
        }}
        collapsed={searchCollapsed}
        onToggleCollapsed={() => setSearchCollapsed((collapsed) => !collapsed)}
        compactFieldName="name"
        compactPlaceholder="Tìm kiếm theo tên đối tác..."
      />

      {isListView ? (
        <>
          <ListDataGrid
            rows={paginatedCollaborators}
            columns={columns}
            rowKey={(item) => item.collabId}
            loading={loading}
            emptyText="Chưa có đối tác nào."
            startIndex={(page - 1) * pageSize}
            selectedRowKeys={validSelectedIds}
            minWidth="760px"
            onToggleRow={handleToggleRow}
            onTogglePage={togglePageSelection}
          />

          <ListPagination
            totalItems={filteredCollaborators.length}
            page={page}
            pageSize={pageSize}
            totalPages={totalPages}
            onPageSizeChange={(nextSize) => {
              clearSelection();
              setPageSize(nextSize);
              setPage(1);
            }}
            onPageChange={(nextPage) => {
              clearSelection();
              setPage(nextPage);
            }}
          />
        </>
      ) : (
        <CollaboratorPreview
          collaborators={collaborators}
          settings={settings}
          onSettingsChange={updateSettings}
          onSave={saveSettings}
          saving={settingsSaving}
        />
      )}

      {showModal && (
        <CollaboratorModal
          form={form}
          editingId={editingId}
          loading={saving}
          fileInputRef={fileInputRef}
          onChange={setForm}
          onClose={closeModal}
          onSubmit={handleSubmit}
          onFileSelect={handleFileSelect}
          onOpenMedia={openMediaModal}
        />
      )}

      {showMediaModal && (
        <CollaboratorMediaModal
          mediaList={mediaList}
          loading={mediaLoading}
          page={mediaPage}
          pageSize={mediaPageSize}
          totalItems={mediaTotal}
          totalPages={mediaTotalPages}
          onPageChange={handleMediaPageChange}
          onPageSizeChange={handleMediaPageSizeChange}
          onClose={closeMediaModal}
          onSelect={selectMedia}
        />
      )}

      {bulkDeleteOpen && (
        <ConfirmDialog
          open
          onClose={() => setBulkDeleteOpen(false)}
          onConfirm={confirmBulkDelete}
          title="Xóa đối tác"
          message={`Bạn có chắc muốn xóa ${validSelectedIds.length} đối tác đã chọn không?`}
          confirmText="Xác nhận xóa"
          cancelText="Hủy"
          danger
          loading={saving}
          buttonSize="compact"
          cancelButtonStyle={LIST_BUTTON_STYLES.secondary}
          confirmButtonStyle={LIST_BUTTON_STYLES.danger}
        />
      )}
    </ListPage>
  );
}
