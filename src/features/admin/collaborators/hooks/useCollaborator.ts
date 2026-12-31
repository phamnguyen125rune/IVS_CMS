'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';

import { useToast } from '@/components/ui';
import type { Collaborator, CollaboratorForm, Media } from '@/types/collaborator.type';
import { initialForm } from '@/types/collaborator.type';
import { apiFetch } from '@/utils/api-client';

type CollaboratorViewMode = 'list' | 'grid';

interface CollaboratorSettings {
  heroEyebrow: string;
  heroTitle: string;
  heroDescription: string;
  heroBgMode: 'theme' | 'image' | 'custom_gradient';
  heroBgColorStart: string;
  heroBgColorEnd: string;
  heroBgImageUrl: string;
  heroBgOverlayOpacity: number;

  columnsPerRow: number;
  showHero: boolean;
  showCollaborators: boolean;
  showCta: boolean;
  sectionOrder: string[];

  ctaTitle: string;
  ctaDescription: string;

  ctaBgMode: 'theme' | 'image' | 'custom_gradient';
  ctaBgColorStart: string;
  ctaBgColorEnd: string;
  ctaBgImageUrl: string;
  ctaBgOverlayOpacity: number;

  ctaButtonText: string;
  ctaButtonUrl: string;
  ctaImageUrl: string;
  ctaImageAlt: string;
  ctaOverlayOpacity: number;
  ctaPrimaryBtnText: string;
  ctaPrimaryBtnUrl: string;
  ctaSecondaryBtnText: string;
  ctaSecondaryBtnUrl: string;

  seoTitle: string;
  seoDescription: string;
  seoOgImageUrl: string;

  [key: string]: unknown;
}

interface CollaboratorContentJson {
  settings?: Record<string, unknown>;
  [key: string]: unknown;
}

interface CollaboratorSettingResponse {
  settingId: number;
  contentJson: CollaboratorContentJson;
  createdAt?: string;
  createdBy?: number | null;
  updatedAt?: string;
  updatedBy?: number | null;
}

const DEFAULT_SETTINGS: CollaboratorSettings = {
  heroEyebrow: 'Đối tác & Khách hàng',
  heroTitle: 'Đồng hành cùng sự phát triển',
  heroDescription:
    'Hơn 500+ doanh nghiệp hàng đầu đã tin tưởng và lựa chọn CMS làm đối tác chiến lược trong hành trình chuyển đổi số.',
  heroBgMode: 'theme',
  heroBgColorStart: '#0f172a',
  heroBgColorEnd: '#1e3a5f',
  heroBgImageUrl: '',
  heroBgOverlayOpacity: 60,
  columnsPerRow: 4,
  showHero: true,
  showCollaborators: true,
  showCta: true,
  sectionOrder: ['hero', 'collaborators', 'cta'],
  ctaTitle: 'Trở thành đối tác của chúng tôi',
  ctaDescription:
    'Cùng nhau xây dựng những giải pháp công nghệ mang tính đột phá và tạo ra giá trị bền vững cho doanh nghiệp.',
  ctaBgMode: 'theme',
  ctaBgColorStart: '#0f172a',
  ctaBgColorEnd: '#1e3a5f',
  ctaBgImageUrl: '',
  ctaBgOverlayOpacity: 60,
  ctaButtonText: 'Liên hệ hợp tác',
  ctaButtonUrl: '/lien-he',
  ctaImageUrl: '',
  ctaImageAlt: '',
  ctaOverlayOpacity: 60,
  ctaPrimaryBtnText: 'Liên hệ ngay',
  ctaPrimaryBtnUrl: '/lien-he',
  ctaSecondaryBtnText: '',
  ctaSecondaryBtnUrl: '',
  seoTitle: 'Đối tác & Khách hàng | CMS',
  seoDescription: '',
  seoOgImageUrl: '',
};

const VALID_SECTIONS = ['hero', 'collaborators', 'cta'];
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

  // ==================== COLLABORATOR DATA ====================

  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [form, setForm] = useState<CollaboratorForm>(initialForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<CollaboratorViewMode>('list');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // ==================== FILTER & PAGINATION ====================

  const [filterValues, setFilterValues] = useState<Record<string, string>>({
    ...EMPTY_FILTERS,
  });

  const [appliedFilters, setAppliedFilters] = useState<Record<string, string>>({
    ...EMPTY_FILTERS,
  });

  const [searchCollapsed, setSearchCollapsed] = useState(true);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const isListView = viewMode === 'list';

  // ==================== COLLABORATOR SETTINGS ====================

  const [contentJson, setContentJson] = useState<CollaboratorContentJson>({
    settings: DEFAULT_SETTINGS,
  });

  const [settingsSaving, setSettingsSaving] = useState(false);

  const settings = useMemo<CollaboratorSettings>(() => {
    const savedSettings = contentJson.settings ?? {};

    const columns = Number(savedSettings.columnsPerRow);
    const overlayOpacity = Number(savedSettings.heroBgOverlayOpacity);
    const ctaOpacity = Number(savedSettings.ctaOverlayOpacity);

    const savedOrder = Array.isArray(savedSettings.sectionOrder)
      ? savedSettings.sectionOrder.filter(
          (item): item is string => typeof item === 'string' && VALID_SECTIONS.includes(item)
        )
      : [];

    const sectionOrder = [
      ...new Set(savedOrder),
      ...VALID_SECTIONS.filter((item) => !savedOrder.includes(item)),
    ];

    return {
      ...DEFAULT_SETTINGS,
      ...savedSettings,

      columnsPerRow:
        Number.isInteger(columns) && columns >= 2 && columns <= 6
          ? columns
          : DEFAULT_SETTINGS.columnsPerRow,

      heroBgOverlayOpacity: Number.isFinite(overlayOpacity)
        ? Math.min(100, Math.max(0, overlayOpacity))
        : DEFAULT_SETTINGS.heroBgOverlayOpacity,

      ctaOverlayOpacity: Number.isFinite(ctaOpacity)
        ? Math.min(100, Math.max(0, ctaOpacity))
        : DEFAULT_SETTINGS.ctaOverlayOpacity,

      sectionOrder,

      showHero:
        typeof savedSettings.showHero === 'boolean'
          ? savedSettings.showHero
          : DEFAULT_SETTINGS.showHero,

      showCollaborators:
        typeof savedSettings.showCollaborators === 'boolean'
          ? savedSettings.showCollaborators
          : DEFAULT_SETTINGS.showCollaborators,

      showCta:
        typeof savedSettings.showCta === 'boolean'
          ? savedSettings.showCta
          : DEFAULT_SETTINGS.showCta,

      ctaButtonText:
        typeof savedSettings.ctaButtonText === 'string'
          ? savedSettings.ctaButtonText
          : typeof savedSettings.ctaPrimaryBtnText === 'string'
            ? savedSettings.ctaPrimaryBtnText
            : DEFAULT_SETTINGS.ctaButtonText,

      ctaButtonUrl:
        typeof savedSettings.ctaButtonUrl === 'string'
          ? savedSettings.ctaButtonUrl
          : typeof savedSettings.ctaPrimaryBtnUrl === 'string'
            ? savedSettings.ctaPrimaryBtnUrl
            : DEFAULT_SETTINGS.ctaButtonUrl,
    } as CollaboratorSettings;
  }, [contentJson]);

  const loadSettings = useCallback(async () => {
    try {
      const result = await apiFetch<CollaboratorSettingResponse>('/api/v1/collaborator-settings', {
        method: 'GET',
      });

      const savedContent = result?.contentJson ?? {};
      const savedSettings = savedContent.settings ?? {};

      setContentJson({
        ...savedContent,
        settings: {
          ...DEFAULT_SETTINGS,
          ...savedSettings,
        },
      });
    } catch (error) {
      console.error('Load collaborator settings error:', error);
      toast.error('Không thể tải cấu hình đối tác.');
    }
  }, [toast]);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const updateSettings = useCallback((changes: Partial<CollaboratorSettings>) => {
    setContentJson((current) => ({
      ...current,
      settings: {
        ...(current.settings ?? {}),
        ...changes,
      },
    }));
  }, []);

  const saveSettings = useCallback(async () => {
    if (settingsSaving) return;

    try {
      setSettingsSaving(true);

      const nextSettings: CollaboratorSettings = {
        ...DEFAULT_SETTINGS,
        ...(contentJson.settings ?? {}),
        ...settings,
        ctaPrimaryBtnText: settings.ctaButtonText,
        ctaPrimaryBtnUrl: settings.ctaButtonUrl,
      };

      const nextContentJson: CollaboratorContentJson = {
        ...contentJson,
        settings: nextSettings,
      };

      const result = await apiFetch<CollaboratorSettingResponse>('/api/v1/collaborator-settings', {
        method: 'PUT',
        body: JSON.stringify({
          contentJson: nextContentJson,
        }),
      });

      setContentJson(result?.contentJson ?? nextContentJson);

      toast.success('Đã lưu cấu hình thành công.');
    } catch (error) {
      console.error('Save collaborator settings error:', error);
      toast.error('Lưu cấu hình thất bại.');
    } finally {
      setSettingsSaving(false);
    }
  }, [contentJson, settings, settingsSaving, toast]);

  // ==================== MEDIA STATES ====================

  const [mediaPage, setMediaPage] = useState(1);
  const [mediaPageSize, setMediaPageSize] = useState(10);
  const [mediaTotal, setMediaTotal] = useState(0);
  const [mediaTotalPages, setMediaTotalPages] = useState(1);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [mediaList, setMediaList] = useState<Media[]>([]);

  // ==================== MODAL STATES ====================

  const [showModal, setShowModal] = useState(false);
  const [showMediaModal, setShowMediaModal] = useState(false);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // ==================== LOAD COLLABORATORS ====================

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

  // ==================== FILTER & PAGINATION LOGIC ====================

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

  // ==================== MEDIA ====================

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

  // ==================== MODAL ====================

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

  // ==================== UPLOAD IMAGE ====================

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

  // ==================== CREATE / UPDATE ====================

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

  // ==================== BULK DELETE ====================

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

  // ==================== BULK VISIBILITY ====================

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

  // ==================== MOVE ====================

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

  // ==================== RETURN ====================

  return {
    collaborators,
    form,
    setForm,
    editingId,
    viewMode,

    settings,
    updateSettings,
    saveSettings,
    settingsSaving,
    loadSettings,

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
