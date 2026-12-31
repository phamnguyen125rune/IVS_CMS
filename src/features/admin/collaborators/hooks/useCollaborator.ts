'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';

import { useToast } from '@/components/ui';
import type { Collaborator, CollaboratorForm, Media } from '@/types/collaborator.type';
import { initialForm } from '@/types/collaborator.type';

type CollaboratorViewMode = 'list' | 'grid';

const BULK_CONCURRENCY = 10;
const EMPTY_FILTERS = { name: '', visibility: 'ALL' };

async function runInBatches<T>(
  items: T[],
  task: (item: T) => Promise<unknown>
): Promise<PromiseSettledResult<T>[]> {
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

export function useCollaborator() {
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
  const [mediaPage, setMediaPage] = useState(1);
  const [mediaPageSize, setMediaPageSize] = useState(10);
  const [mediaTotal, setMediaTotal] = useState(0);
  const [mediaTotalPages, setMediaTotalPages] = useState(1);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [mediaList, setMediaList] = useState<Media[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [showMediaModal, setShowMediaModal] = useState(false);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isListView = viewMode === 'list';

  const loadCollaborators = useCallback(async () => {
    try {
      setLoading(true);

      const response = await fetch('/api/v1/collaborator');

      if (!response.ok) {
        throw new Error('Không thể lấy danh sách đối tác');
      }

      const result = await response.json();
      const data = result.data ?? result.result ?? result;

      setCollaborators(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error(error);
      toast.error('Không thể tải danh sách đối tác.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadCollaborators();
  }, [loadCollaborators]);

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
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  const visibleIds = useMemo(
    () => new Set(paginatedCollaborators.map((item) => item.collabId)),
    [paginatedCollaborators]
  );

  const validSelectedIds = useMemo(
    () => selectedIds.filter((id) => visibleIds.has(id)),
    [selectedIds, visibleIds]
  );

  const selectedItems = useMemo(
    () => paginatedCollaborators.filter((item) => validSelectedIds.includes(item.collabId)),
    [paginatedCollaborators, validSelectedIds]
  );

  const clearSelection = useCallback(() => {
    setSelectedIds([]);
  }, []);

  const handleViewModeChange = (nextMode: string) => {
    clearSelection();
    setViewMode(nextMode as CollaboratorViewMode);
  };

  const togglePageSelection = (checked: boolean) => {
    setSelectedIds(checked ? paginatedCollaborators.map((item) => item.collabId) : []);
  };

  const handleToggleRow = (collabId: string | number) => {
    const id = Number(collabId);

    setSelectedIds((current) => {
      const active = current.filter((item) => visibleIds.has(item));

      return active.includes(id) ? active.filter((item) => item !== id) : [...active, id];
    });
  };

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

  const openMediaModal = () => {
    setMediaPage(1);
    setShowMediaModal(true);
  };

  const closeMediaModal = () => {
    setShowMediaModal(false);
  };

  const selectMedia = (media: Media) => {
    setForm((prev) => ({
      ...prev,
      companyImage: media.filePath,
    }));

    setShowMediaModal(false);
  };

  const handleMediaPageChange = (nextPage: number) => {
    setMediaPage(nextPage);
  };

  const handleMediaPageSizeChange = (nextSize: number) => {
    setMediaPageSize(nextSize);
    setMediaPage(1);
  };

  const handleFileSelect = async (e: ChangeEvent<HTMLInputElement>) => {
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

      setForm((prev) => ({
        ...prev,
        companyImage: media.filePath,
      }));

      toast.success('Đã tải ảnh lên và chọn ảnh cho đối tác.');
    } catch (error) {
      console.error(error);
      toast.error('Upload ảnh thất bại');
    } finally {
      setSaving(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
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
        const response = await fetch(`/api/v1/collaborator/${id}`, {
          method: 'DELETE',
        });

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
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            collabName: item.collabName,
            description: item.description ?? '',
            position: item.position,
            companyImage: item.companyImage,
            visible: nextVisible,
          }),
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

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

    const updatedList = newList.map((item, index) => ({
      ...item,
      position: index + 1,
    }));

    setCollaborators(updatedList);

    try {
      setSaving(true);

      await Promise.all(
        updatedList.map((item) =>
          fetch(`/api/v1/collaborator/${item.collabId}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              collabName: item.collabName,
              description: item.description ?? '',
              position: item.position,
              companyImage: item.companyImage,
              visible: item.visible,
            }),
          }).then((response) => {
            if (!response.ok) {
              throw new Error(`HTTP ${response.status}`);
            }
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

  return {
    collaborators,
    form,
    setForm,
    editingId,
    viewMode,
    columnsPerRow,
    setColumnsPerRow,
    isListView,
    filterValues,
    setFilterValues,
    appliedFilters,
    setAppliedFilters,
    searchCollapsed,
    setSearchCollapsed,
    isFiltered,
    page,
    setPage,
    pageSize,
    setPageSize,
    totalPages,
    filteredCollaborators,
    paginatedCollaborators,
    selectedIds,
    validSelectedIds,
    selectedItems,
    visibleIds,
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
    loadCollaborators,
    handleFileSelect,
    handleSubmit,
    confirmBulkDelete,
    handleBulkVisibility,
    handleMove,
  };
}
