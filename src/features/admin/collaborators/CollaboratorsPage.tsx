/* eslint-disable @next/next/no-img-element */
'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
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
import { Badge, ConfirmDialog, useToast } from '@/components/ui';
import type { Collaborator, CollaboratorForm, Media } from '@/types/collaborator.type';
import { initialForm } from '@/types/collaborator.type';

import CollaboratorMediaModal from './components/CollaboratorMediaModal';
import CollaboratorModal from './components/CollaboratorModal';
import CollaboratorPreview from './components/CollaboratorPreview';

type CollaboratorViewMode = 'list' | 'grid';

const BULK_CONCURRENCY = 10;

const EMPTY_FILTERS = {
  name: '',
  visibility: 'ALL',
};

export default function CollaboratorPage() {
  const toast = useToast();
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [form, setForm] = useState<CollaboratorForm>(initialForm);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [viewMode, setViewMode] = useState<CollaboratorViewMode>('list');
  const [columnsPerRow, setColumnsPerRow] = useState(4);
  const [filterValues, setFilterValues] = useState<Record<string, string>>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<Record<string, string>>(EMPTY_FILTERS);
  const [searchCollapsed, setSearchCollapsed] = useState(true);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [showModal, setShowModal] = useState(false);
  const [showMediaModal, setShowMediaModal] = useState(false);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [mediaList, setMediaList] = useState<Media[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const isListView = viewMode === 'list';

  useAdminPageHeader({
    title: 'Quản lý Đối tác',
    description: isListView
      ? 'Danh sách đối tác và cộng tác viên'
      : 'Review giao diện hiển thị đối tác ở trang khách hàng',
  });

  const loadCollaborators = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/v1/collaborator');
      if (!response.ok) {
        throw new Error('Không thể lấy danh sách đối tác');
      }
      const result = await response.json();
      setCollaborators(result.data ?? result);
    } catch (error) {
      console.error(error);
      toast.error('Không thể tải danh sách đối tác.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCollaborators();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredCollaborators = useMemo(() => {
    const keyword = (appliedFilters.name ?? '').trim().toLowerCase();
    const visibility = appliedFilters.visibility ?? 'ALL';

    return collaborators.filter((item) => {
      const matchesName = !keyword || item.collabName.toLowerCase().includes(keyword);
      const matchesVisibility =
        visibility === 'ALL' || (visibility === 'VISIBLE' ? item.visible : !item.visible);
      return matchesName && matchesVisibility;
    });
  }, [appliedFilters, collaborators]);

  const isFiltered =
    Boolean((appliedFilters.name ?? '').trim()) || (appliedFilters.visibility ?? 'ALL') !== 'ALL';

  const totalPages = Math.max(1, Math.ceil(filteredCollaborators.length / pageSize));
  const paginatedCollaborators = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredCollaborators.slice(start, start + pageSize);
  }, [filteredCollaborators, page, pageSize]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const visibleIds = new Set(paginatedCollaborators.map((item) => item.collabId));
  const validSelectedIds = selectedIds.filter((id) => visibleIds.has(id));
  const selectedItems = paginatedCollaborators.filter((item) =>
    validSelectedIds.includes(item.collabId)
  );

  function clearSelection() {
    setSelectedIds([]);
  }

  function handleViewModeChange(nextMode: string) {
    clearSelection();
    setViewMode(nextMode as CollaboratorViewMode);
  }

  function togglePageSelection(checked: boolean) {
    setSelectedIds(checked ? paginatedCollaborators.map((item) => item.collabId) : []);
  }

  const loadMedia = async () => {
    try {
      setMediaLoading(true);
      const response = await fetch('/api/v1/media');
      if (!response.ok) {
        throw new Error('Không thể lấy danh sách media');
      }
      const result = await response.json();
      const data = result.data ?? result;
      const images = (Array.isArray(data) ? data : []).filter(
        (media: Media) =>
          media.mimeType?.startsWith('image/') || media.fileType?.toLowerCase() === 'image'
      );
      setMediaList(images);
    } catch (error) {
      console.error(error);
      toast.error('Không thể tải danh sách Media');
    } finally {
      setMediaLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      collabName: '',
      description: '',
      position: collaborators.length + 1,
      companyImage: '',
    });
    setShowModal(true);
  };

  const openEditModal = (collaborator: Collaborator) => {
    setEditingId(collaborator.collabId);
    setForm({
      collabName: collaborator.collabName,
      description: collaborator.description ?? '',
      position: collaborator.position,
      companyImage: collaborator.companyImage,
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setForm(initialForm);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.warning('Vui lòng chọn file hình ảnh');
      e.target.value = '';
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.warning('Hình ảnh không được vượt quá 10MB');
      e.target.value = '';
      return;
    }

    try {
      setSaving(true);
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/v1/media/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Upload ảnh thất bại');
      }

      const result = await response.json();
      const media = result.data ?? result;

      if (!media.filePath) {
        throw new Error('API Media không trả về filePath');
      }

      setForm((prev) => ({ ...prev, companyImage: media.filePath }));
      toast.success('Đã tải ảnh lên và chọn ảnh cho đối tác.');
    } catch (error) {
      console.error(error);
      toast.error('Upload ảnh thất bại');
    } finally {
      setSaving(false);
      e.target.value = '';
    }
  };

  const openMediaModal = async () => {
    await loadMedia();
    setShowMediaModal(true);
  };

  const selectMedia = (media: Media) => {
    setForm((prev) => ({ ...prev, companyImage: media.filePath }));
    setShowMediaModal(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.companyImage) {
      toast.warning('Vui lòng chọn hình ảnh');
      return;
    }

    try {
      setSaving(true);
      const url = editingId ? `/api/v1/collaborator/${editingId}` : '/api/v1/collaborator';
      const currentCollaborator = editingId
        ? collaborators.find((item) => item.collabId === editingId)
        : null;

      const response = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          collabName: form.collabName,
          description: form.description,
          position: editingId ? form.position : collaborators.length + 1,
          companyImage: form.companyImage,
          visible: editingId ? (currentCollaborator?.visible ?? true) : true,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      toast.success(editingId ? 'Đã cập nhật đối tác.' : 'Đã thêm đối tác.');
      closeModal();
      await loadCollaborators();
    } catch (error) {
      console.error(error);
      toast.error('Không thể lưu đối tác.');
    } finally {
      setSaving(false);
    }
  };

  const confirmBulkDelete = async () => {
    if (validSelectedIds.length === 0 || saving) return;

    try {
      setSaving(true);
      const results = await runInBatches(validSelectedIds, async (id) => {
        const response = await fetch(`/api/v1/collaborator/${id}`, { method: 'DELETE' });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
      });

      const succeededIds = results.flatMap((result) =>
        result.status === 'fulfilled' ? [result.value] : []
      );
      const failed = results.length - succeededIds.length;

      if (succeededIds.length > 0) {
        await loadCollaborators();
        setSelectedIds((current) =>
          current.filter((id) => visibleIds.has(id) && !succeededIds.includes(id))
        );
      }

      if (failed === 0) {
        toast.success(`Đã xóa ${succeededIds.length} đối tác.`);
      } else if (succeededIds.length === 0) {
        toast.error(`Không thể xóa ${failed} đối tác đã chọn.`);
      } else {
        toast.error(`Đã xóa ${succeededIds.length} đối tác; ${failed} đối tác thất bại.`);
      }
      setBulkDeleteOpen(false);
    } catch (error) {
      console.error(error);
      toast.error('Xóa đối tác thất bại.');
    } finally {
      setSaving(false);
    }
  };

  const handleBulkVisibility = async (nextVisible: boolean) => {
    if (!isListView) {
      toast.warning('Vui lòng chuyển sang tab Danh sách để thao tác.');
      return;
    }
    if (saving) {
      toast.warning('Đang xử lý thao tác khác. Vui lòng đợi.');
      return;
    }
    if (selectedItems.length === 0) {
      toast.warning('Vui lòng chọn ít nhất một đối tác.');
      return;
    }

    const targets = selectedItems.filter((item) => item.visible !== nextVisible);
    if (targets.length === 0) {
      toast.warning(
        nextVisible
          ? 'Tất cả đối tác đã chọn đang được hiển thị.'
          : 'Tất cả đối tác đã chọn đang bị ẩn.'
      );
      return;
    }

    try {
      setSaving(true);
      const results = await runInBatches(targets, async (item) => {
        const response = await fetch(`/api/v1/collaborator/${item.collabId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            collabName: item.collabName,
            description: item.description ?? '',
            position: item.position,
            companyImage: item.companyImage,
            visible: nextVisible,
          }),
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return item.collabId;
      });

      const succeededCount = results.filter((result) => result.status === 'fulfilled').length;
      const failed = results.length - succeededCount;

      if (succeededCount > 0) {
        await loadCollaborators();
        clearSelection();
      }

      if (failed === 0) {
        toast.success(
          nextVisible
            ? `Đã hiển thị ${succeededCount} đối tác.`
            : `Đã ẩn ${succeededCount} đối tác.`
        );
      } else {
        toast.error(`Đã cập nhật ${succeededCount} đối tác; ${failed} đối tác thất bại.`);
      }
    } catch (error) {
      console.error(error);
      toast.error('Không thể thay đổi trạng thái hiển thị.');
    } finally {
      setSaving(false);
    }
  };

  const handleMove = async (direction: 'up' | 'down') => {
    if (!isListView) {
      toast.warning('Vui lòng chuyển sang tab Danh sách để sắp xếp thứ tự.');
      return;
    }
    if (isFiltered) {
      toast.warning('Vui lòng xóa bộ lọc trước khi thay đổi thứ tự.');
      return;
    }
    if (selectedItems.length !== 1) {
      toast.warning('Vui lòng chọn đúng một đối tác để thay đổi thứ tự.');
      return;
    }
    if (saving) {
      toast.warning('Đang xử lý thao tác khác. Vui lòng đợi.');
      return;
    }

    const target = selectedItems[0];
    const currentIndex = collaborators.findIndex((item) => item.collabId === target.collabId);
    const swapIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;

    if (currentIndex === -1 || swapIndex < 0 || swapIndex >= collaborators.length) {
      toast.warning(
        direction === 'up' ? 'Đối tác đang ở vị trí đầu tiên.' : 'Đối tác đang ở vị trí cuối cùng.'
      );
      return;
    }

    const newList = [...collaborators];
    const [moved] = newList.splice(currentIndex, 1);
    newList.splice(swapIndex, 0, moved);
    const updatedList = newList.map((item, index) => ({ ...item, position: index + 1 }));
    setCollaborators(updatedList);

    try {
      setSaving(true);
      await Promise.all(
        updatedList.map((item) =>
          fetch(`/api/v1/collaborator/${item.collabId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              collabName: item.collabName,
              description: item.description ?? '',
              position: item.position,
              companyImage: item.companyImage,
              visible: item.visible,
            }),
          }).then((response) => {
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
          })
        )
      );
      toast.success('Đã cập nhật thứ tự đối tác.');
    } catch (error) {
      console.error(error);
      toast.error('Không thể lưu thứ tự đối tác.');
      await loadCollaborators();
    } finally {
      setSaving(false);
    }
  };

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
            <span className="text-[10px] text-text-muted">No image</span>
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
      render: (item) => (
        <span className="font-mono tabular-nums text-xs text-text-secondary">{item.position}</span>
      ),
    },
    {
      key: 'visible',
      header: 'Hiển thị',
      align: 'center',
      className: 'w-28',
      nowrap: true,
      render: (item) => (
        <Badge variant={item.visible ? 'success' : 'default'}>
          {item.visible ? 'Hiển thị' : 'Đang ẩn'}
        </Badge>
      ),
    },
    {
      key: 'createdAt',
      header: 'Ngày tạo',
      align: 'center',
      className: 'w-32',
      nowrap: true,
      render: (item) => (
        <span className="text-xs text-text-secondary">
          {item.createdAt ? new Date(item.createdAt).toLocaleDateString('vi-VN') : '-'}
        </span>
      ),
    },
  ];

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

  return (
    <ListPage>
      <div className="flex w-full justify-end">
        <ListActionBar
          selectedCount={isListView ? validSelectedIds.length : 0}
          onCreate={openCreateModal}
          onEdit={() => openEditModal(selectedItems[0])}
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
              { key: 'list', label: 'Danh sách', count: collaborators.length },
              { key: 'grid', label: 'Dạng lưới' },
            ]}
          />
        }
        onChange={(name, value) => setFilterValues((current) => ({ ...current, [name]: value }))}
        onSearch={() => {
          clearSelection();
          setAppliedFilters({ ...filterValues });
          setPage(1);
        }}
        onReset={() => {
          clearSelection();
          setFilterValues(EMPTY_FILTERS);
          setAppliedFilters(EMPTY_FILTERS);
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
            onToggleRow={(collabId) => {
              const id = Number(collabId);
              setSelectedIds((current) => {
                const active = current.filter((item) => visibleIds.has(item));
                return active.includes(id) ? active.filter((item) => item !== id) : [...active, id];
              });
            }}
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
          columnsPerRow={columnsPerRow}
          onColumnsChange={setColumnsPerRow}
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
          onClose={() => setShowMediaModal(false)}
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

async function runInBatches<T>(items: T[], task: (item: T) => Promise<unknown>) {
  const results: PromiseSettledResult<T>[] = [];
  for (let offset = 0; offset < items.length; offset += BULK_CONCURRENCY) {
    const batch = items.slice(offset, offset + BULK_CONCURRENCY);
    results.push(
      ...(await Promise.allSettled(
        batch.map(async (item) => {
          await task(item);
          return item;
        })
      ))
    );
  }
  return results;
}
