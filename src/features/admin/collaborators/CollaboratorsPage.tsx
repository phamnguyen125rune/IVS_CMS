/* eslint-disable @next/next/no-img-element */
'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpDown, Eye, EyeOff, Save, X } from 'lucide-react';

import '@/features/admin/collaborators/styles/Collaborator.css';

import { ClientPageActionBar } from '@/components/admin/client-page-management';
import {
  ListActionBar,
  ListDataGrid,
  ListPage,
  ListPagination,
  ListSearchFilters,
  ListTabs,
  createDragHandleColumn,
  useListReorder,
  type ListDataGridColumn,
  type ListExtraAction,
  type ListSearchField,
} from '@/components/admin/list-management';
import { LIST_BUTTON_STYLES } from '@/components/admin/list-management/button-colors';
import { useAdminPageHeader } from '@/components/layout/admin/AdminPageHeaderContext';
import { ConfirmDialog, useToast } from '@/components/ui';
import type { Collaborator, CollaboratorForm, Media } from '@/types/collaborator.type';
import { initialForm } from '@/types/collaborator.type';

import CollaboratorDetailModal from './components/CollaboratorDetailModal';
import CollaboratorMediaModal from './components/CollaboratorMediaModal';
import CollaboratorModal from './components/CollaboratorModal';
import CollaboratorPreview from './components/CollaboratorPreview';
import { useCollaborator } from './hooks/useCollaborator';

type CollaboratorViewMode = 'list' | 'grid';

const BULK_CONCURRENCY = 10;

function createEmptyFilters() {
  return {
    name: '',
    description: '',
    visibility: 'ALL',
    fromDate: '',
    toDate: '',
  };
}

export default function CollaboratorPage() {
  const { settings, updateSettings, saveSettings, settingsSaving } = useCollaborator();
  const toast = useToast();
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [form, setForm] = useState<CollaboratorForm>(initialForm);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [viewMode, setViewMode] = useState<CollaboratorViewMode>('list');
  const [columnsPerRow, setColumnsPerRow] = useState(4);
  const [filterValues, setFilterValues] = useState<Record<string, string>>(createEmptyFilters);
  const [appliedFilters, setAppliedFilters] = useState<Record<string, string>>(createEmptyFilters);
  const [searchCollapsed, setSearchCollapsed] = useState(true);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [showModal, setShowModal] = useState(false);
  const [detailItem, setDetailItem] = useState<Collaborator | null>(null);
  const [showMediaModal, setShowMediaModal] = useState(false);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [mediaList, setMediaList] = useState<Media[]>([]);
  const [mediaPage, setMediaPage] = useState(1);
  const [mediaPageSize, setMediaPageSize] = useState(10);
  const [mediaTotal, setMediaTotal] = useState(0);
  const [mediaTotalPages, setMediaTotalPages] = useState(1);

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
    const description = (appliedFilters.description ?? '').trim().toLowerCase();
    const visibility = appliedFilters.visibility ?? 'ALL';
    const fromDate = appliedFilters.fromDate ?? '';
    const toDate = appliedFilters.toDate ?? '';

    return collaborators.filter((item) => {
      const matchesName = !keyword || item.collabName.toLowerCase().includes(keyword);
      const matchesDescription =
        !description || (item.description ?? '').toLowerCase().includes(description);
      const matchesVisibility =
        visibility === 'ALL' || (visibility === 'VISIBLE' ? item.visible : !item.visible);
      const createdDate = item.createdAt ? item.createdAt.slice(0, 10) : '';
      const matchesFromDate = !fromDate || (Boolean(createdDate) && createdDate >= fromDate);
      const matchesToDate = !toDate || (Boolean(createdDate) && createdDate <= toDate);
      return (
        matchesName && matchesDescription && matchesVisibility && matchesFromDate && matchesToDate
      );
    });
  }, [appliedFilters, collaborators]);

  const isFiltered =
    Boolean((appliedFilters.name ?? '').trim()) ||
    Boolean((appliedFilters.description ?? '').trim()) ||
    (appliedFilters.visibility ?? 'ALL') !== 'ALL' ||
    Boolean(appliedFilters.fromDate) ||
    Boolean(appliedFilters.toDate);

  const totalPages = Math.max(1, Math.ceil(filteredCollaborators.length / pageSize));
  const paginatedCollaborators = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredCollaborators.slice(start, start + pageSize);
  }, [filteredCollaborators, page, pageSize]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const reorder = useListReorder<Collaborator, number>({
    items: collaborators,
    getKey: (item) => item.collabId,
    getPosition: (item) => item.position,
    withPosition: (item, position) => ({ ...item, position }),
    itemLabel: 'đối tác',
    onSave: async (changedItems, orderedItems) => {
      await Promise.all(
        changedItems.map((item) =>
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
      setCollaborators(orderedItems);
      toast.success(`Đã cập nhật thứ tự (${changedItems.length} đối tác thay đổi).`);
    },
  });

  const isReordering = reorder.isReordering;
  const displayRows = isReordering ? reorder.draftOrder : paginatedCollaborators;
  const visibleIds = new Set(displayRows.map((item) => item.collabId));
  const validSelectedIds = isReordering
    ? reorder.selectedKeys
    : selectedIds.filter((id) => visibleIds.has(id));
  const selectedItems = displayRows.filter((item) => validSelectedIds.includes(item.collabId));

  function clearSelection() {
    setSelectedIds([]);
    reorder.clearSelectedKeys();
  }

  function handleViewModeChange(nextMode: string) {
    if (isReordering) {
      reorder.cancelReorder();
    }
    clearSelection();
    setViewMode(nextMode as CollaboratorViewMode);
  }

  function handleToggleRow(rowId: string | number) {
    const id = Number(rowId);
    if (isReordering) {
      reorder.toggleKey(id);
      return;
    }
    setSelectedIds((current) => {
      const active = current.filter((item) => visibleIds.has(item));
      return active.includes(id) ? active.filter((item) => item !== id) : [...active, id];
    });
  }

  const loadMedia = useCallback(
    async (targetPage: number, targetPageSize: number) => {
      try {
        setMediaLoading(true);
        const params = new URLSearchParams({
          fileType: 'image',
          page: String(targetPage),
          size: String(targetPageSize),
        });
        const response = await fetch(`/api/v1/media?${params.toString()}`);
        if (!response.ok) {
          throw new Error('Không thể lấy danh sách media');
        }
        const result = await response.json();
        const rawItems = Array.isArray(result) ? result : (result.result ?? result.data ?? []);
        const items = Array.isArray(rawItems) ? rawItems : [];
        const meta = result.meta ?? {};
        setMediaList(items);
        setMediaTotal(Number(meta.total ?? items.length));
        setMediaTotalPages(Math.max(1, Number(meta.pages ?? 1)));
      } catch (error) {
        console.error(error);
        setMediaList([]);
        setMediaTotal(0);
        setMediaTotalPages(1);
        toast.error('Không thể tải danh sách Media');
      } finally {
        setMediaLoading(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    if (!showMediaModal) return;
    void loadMedia(mediaPage, mediaPageSize);
  }, [showMediaModal, mediaPage, mediaPageSize, loadMedia]);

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

  const openMediaModal = () => {
    setMediaPage(1);
    setShowMediaModal(true);
  };

  const handleMediaPageChange = (nextPage: number) => {
    setMediaPage(nextPage);
  };

  const handleMediaPageSizeChange = (nextPageSize: number) => {
    setMediaPageSize(nextPageSize);
    setMediaPage(1);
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
        if (detailItem && succeededIds.includes(detailItem.collabId)) {
          setDetailItem(null);
        }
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

  const startReorderMode = () => {
    const started = reorder.startReorder({
      blocked: !isListView || isFiltered || saving,
      blockedMessage: !isListView
        ? 'Vui lòng chuyển sang tab Danh sách để sắp xếp thứ tự.'
        : isFiltered
          ? 'Vui lòng xóa bộ lọc trước khi sắp xếp thứ tự.'
          : 'Đang xử lý thao tác khác. Vui lòng đợi.',
    });
    if (started) {
      setSelectedIds([]);
    }
  };

  const handleToggleEditingVisibility = async () => {
    if (!editingId || saving) return;
    const target = collaborators.find((item) => item.collabId === editingId);
    if (!target) return;
    const nextVisible = !target.visible;

    try {
      setSaving(true);
      const response = await fetch(`/api/v1/collaborator/${target.collabId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          collabName: target.collabName,
          description: target.description ?? '',
          position: target.position,
          companyImage: target.companyImage,
          visible: nextVisible,
        }),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      await loadCollaborators();
      toast.success(nextVisible ? 'Đã hiển thị đối tác.' : 'Đã ẩn đối tác.');
    } catch (error) {
      console.error(error);
      toast.error('Không thể thay đổi trạng thái hiển thị.');
    } finally {
      setSaving(false);
    }
  };

  const columns: ListDataGridColumn<Collaborator>[] = [
    ...(isReordering
      ? [
          createDragHandleColumn<Collaborator, number>({
            getKey: (item) => item.collabId,
            selectedKeys: reorder.selectedKeys,
          }),
        ]
      : []),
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

  const filterFields: ListSearchField[] = [
    {
      name: 'name',
      label: 'Tên đối tác',
      type: 'text',
      placeholder: 'Tìm kiếm theo tên đối tác...',
    },
    {
      name: 'description',
      label: 'Mô tả',
      type: 'text',
      placeholder: 'Tìm kiếm theo mô tả...',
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
    {
      name: 'fromDate',
      label: 'Từ ngày',
      type: 'date',
      max: filterValues.toDate || undefined,
    },
    {
      name: 'toDate',
      label: 'Đến ngày',
      type: 'date',
      min: filterValues.fromDate || undefined,
    },
  ];

  const extraActions: ListExtraAction[] = isReordering
    ? [
        {
          key: 'save-order',
          label: 'Lưu',
          icon: Save,
          disabled: reorder.savingOrder,
          onClick: () => void reorder.saveOrder(),
          variant: 'primary',
          style: LIST_BUTTON_STYLES.success,
        },
        {
          key: 'cancel-order',
          label: 'Hủy',
          icon: X,
          disabled: reorder.savingOrder,
          onClick: reorder.cancelReorder,
          variant: 'primary',
          style: LIST_BUTTON_STYLES.secondary,
        },
      ]
    : [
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
          key: 'reorder',
          label: 'Sắp xếp',
          icon: ArrowUpDown,
          onClick: startReorderMode,
          variant: 'primary',
          style: LIST_BUTTON_STYLES.aqua,
        },
      ];

  return (
    <ListPage>
      {isListView ? (
        <div className="flex w-full justify-end">
          <ListActionBar
            selectedCount={validSelectedIds.length}
            busy={saving || reorder.savingOrder}
            onCreate={!isReordering ? openCreateModal : undefined}
            onView={!isReordering ? () => setDetailItem(selectedItems[0]) : undefined}
            onEdit={!isReordering ? () => openEditModal(selectedItems[0]) : undefined}
            onDelete={!isReordering ? () => setBulkDeleteOpen(true) : undefined}
            canCreate={!isReordering}
            canView={!isReordering && selectedItems.length === 1}
            canEdit={!isReordering && selectedItems.length === 1}
            canDelete={!isReordering && validSelectedIds.length > 0}
            extraActions={extraActions}
          />
        </div>
      ) : (
        <ClientPageActionBar
          liveHref="/doi-tac"
          busy={settingsSaving}
          extraActions={[
            {
              key: 'save-settings',
              label: settingsSaving ? 'Đang lưu...' : 'Lưu',
              icon: Save,
              loading: settingsSaving,
              style: LIST_BUTTON_STYLES.success,
              onClick: saveSettings,
            },
          ]}
        />
      )}

      {isReordering && (
        <div
          role="status"
          className="rounded-md border border-primary/30 bg-primary-light px-4 py-2.5 text-sm text-text"
        >
          Chế độ sắp xếp: kéo biểu tượng <strong>⋮</strong> để đổi vị trí từng dòng, hoặc tick chọn{' '}
          <strong>cụm dòng liên tiếp</strong> rồi kéo cả cụm. Bấm <strong>Lưu</strong> để cập nhật
          lại thứ tự.
        </div>
      )}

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
          const nextFilters = createEmptyFilters();
          clearSelection();
          setFilterValues(nextFilters);
          setAppliedFilters(nextFilters);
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
            rows={displayRows}
            columns={columns}
            rowKey={(item) => item.collabId}
            loading={loading}
            emptyText="Chưa có đối tác nào."
            startIndex={isReordering ? 0 : (page - 1) * pageSize}
            selectedRowKeys={validSelectedIds}
            minWidth={isReordering ? '820px' : '760px'}
            onToggleRow={handleToggleRow}
            onTogglePage={(checked) =>
              isReordering
                ? reorder.setAllKeys(checked)
                : setSelectedIds(checked ? displayRows.map((item) => item.collabId) : [])
            }
            rowProps={isReordering ? reorder.getRowProps : undefined}
          />

          {!isReordering && (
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
          )}
        </>
      ) : (
        <CollaboratorPreview
          collaborators={collaborators}
          settings={settings}
          onSettingsChange={updateSettings}
          saving={settingsSaving}
        />
      )}

      {detailItem && (
        <CollaboratorDetailModal
          collaborator={detailItem}
          busy={saving}
          onClose={() => setDetailItem(null)}
          onEdit={(target) => {
            setDetailItem(null);
            openEditModal(target);
          }}
          onDelete={(target) => {
            setSelectedIds([target.collabId]);
            setBulkDeleteOpen(true);
          }}
        />
      )}

      {showModal && (
        <CollaboratorModal
          form={form}
          editingId={editingId}
          isVisible={
            editingId
              ? (collaborators.find((item) => item.collabId === editingId)?.visible ?? true)
              : true
          }
          loading={saving}
          fileInputRef={fileInputRef}
          onChange={setForm}
          onClose={closeModal}
          onSubmit={handleSubmit}
          onFileSelect={handleFileSelect}
          onOpenMedia={openMediaModal}
          onToggleVisibility={() => void handleToggleEditingVisibility()}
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
