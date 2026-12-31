'use client';

import { type FormEvent, useCallback, useEffect, useMemo, useState } from 'react';

import { getDefaultDateRange } from '@/components/admin/list-management';
import { useToast } from '@/components/ui';
import { categoryService } from '@/services/category.service';
import { tagService } from '@/services/tag.service';
import type { PostCategory } from '@/types/category.type';
import type { Tag } from '@/types/tag.type';

export type PostCategoryTab = 'categories' | 'tags';

export interface PostCategoryListFilters extends Record<string, string> {
  name: string;
  slug: string;
  fromDate: string;
  toDate: string;
}

export interface PostCategoryRow {
  kind: PostCategoryTab;
  id: number;
  name: string;
  slug: string;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: number;
  updatedBy?: number;
}

export interface PostCategoryFormValues {
  name: string;
  slug: string;
}

export interface PostCategoryBulkResult {
  succeededIds: number[];
  failed: number;
}

const BULK_DELETE_CONCURRENCY = 10;

function createEmptyFilters(): PostCategoryListFilters {
  const { fromDate, toDate } = getDefaultDateRange();
  return {
    name: '',
    slug: '',
    fromDate,
    toDate,
  };
}

const EMPTY_FORM: PostCategoryFormValues = {
  name: '',
  slug: '',
};

export function slugifyCategory(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function mapCategoryToRow(item: PostCategory): PostCategoryRow {
  return {
    kind: 'categories',
    id: item.categoryId,
    name: item.categoryName,
    slug: item.slug,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    createdBy: item.createdBy,
    updatedBy: item.updatedBy,
  };
}

function mapTagToRow(item: Tag): PostCategoryRow {
  return {
    kind: 'tags',
    id: item.tagId,
    name: item.tagName,
    slug: item.slug,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    createdBy: item.createdBy,
    updatedBy: item.updatedBy,
  };
}

export function usePostCategories(initialTab: PostCategoryTab = 'categories') {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<PostCategoryTab>(initialTab);
  const [categories, setCategories] = useState<PostCategory[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [filterValues, setFilterValues] = useState<PostCategoryListFilters>(createEmptyFilters);
  const [appliedFilters, setAppliedFilters] = useState<PostCategoryListFilters>(createEmptyFilters);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSizeState] = useState(10);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PostCategoryRow | null>(null);
  const [form, setForm] = useState<PostCategoryFormValues>(EMPTY_FORM);

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailItem, setDetailItem] = useState<PostCategoryRow | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [categoryData, tagData] = await Promise.all([
        categoryService.getAllCategories(),
        tagService.getAllTags(),
      ]);
      setCategories(categoryData || []);
      setTags(tagData || []);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Không thể tải danh mục bài viết và thẻ từ khóa.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const rows = useMemo<PostCategoryRow[]>(() => {
    return activeTab === 'categories' ? categories.map(mapCategoryToRow) : tags.map(mapTagToRow);
  }, [activeTab, categories, tags]);

  const filteredItems = useMemo(() => {
    const keywordName = appliedFilters.name.trim().toLowerCase();
    const keywordSlug = appliedFilters.slug.trim().toLowerCase();
    const fromDate = appliedFilters.fromDate;
    const toDate = appliedFilters.toDate;

    return rows.filter((item) => {
      const matchesName = !keywordName || item.name.toLowerCase().includes(keywordName);
      const matchesSlug = !keywordSlug || (item.slug || '').toLowerCase().includes(keywordSlug);
      const createdDate = item.createdAt ? item.createdAt.slice(0, 10) : '';
      const matchesFromDate = !fromDate || (Boolean(createdDate) && createdDate >= fromDate);
      const matchesToDate = !toDate || (Boolean(createdDate) && createdDate <= toDate);
      return matchesName && matchesSlug && matchesFromDate && matchesToDate;
    });
  }, [appliedFilters, rows]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const paginatedItems = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredItems.slice(start, start + pageSize);
  }, [filteredItems, page, pageSize]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const resetFilters = useCallback(() => {
    const nextFilters = createEmptyFilters();
    setFilterValues(nextFilters);
    setAppliedFilters(nextFilters);
    setPage(1);
  }, []);

  const selectTab = useCallback(
    (tab: PostCategoryTab) => {
      if (tab === activeTab) return;
      setActiveTab(tab);
      setError('');
      resetFilters();
    },
    [activeTab, resetFilters]
  );

  const updateFilter = useCallback((name: string, value: string) => {
    setFilterValues((current) => ({ ...current, [name]: value }));
  }, []);

  const submitSearch = useCallback(() => {
    setAppliedFilters({ ...filterValues });
    setPage(1);
  }, [filterValues]);

  const setPageSize = useCallback((nextSize: number) => {
    setPageSizeState(nextSize);
    setPage(1);
  }, []);

  const openCreateModal = useCallback(() => {
    setError('');
    setEditingItem(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  }, []);

  const openEditModal = useCallback((item: PostCategoryRow) => {
    if (item.kind !== 'categories') return;
    setError('');
    setEditingItem(item);
    setForm({
      name: item.name,
      slug: item.slug || '',
    });
    setFormOpen(true);
  }, []);

  const closeFormModal = useCallback(() => {
    setFormOpen(false);
    setEditingItem(null);
    setForm(EMPTY_FORM);
  }, []);

  const updateForm = useCallback(
    (patch: Partial<PostCategoryFormValues>) => {
      setForm((current) => {
        const next = { ...current, ...patch };
        if (!editingItem && patch.name !== undefined && patch.slug === undefined) {
          next.slug = slugifyCategory(patch.name);
        }
        return next;
      });
    },
    [editingItem]
  );

  const openDetailModal = useCallback(async (item: PostCategoryRow) => {
    setError('');
    setDetailOpen(true);
    setDetailItem(item);

    if (item.kind !== 'categories') {
      setDetailLoading(false);
      return;
    }

    setDetailLoading(true);
    try {
      const fresh = await categoryService.getCategoryById(item.id);
      setDetailItem(mapCategoryToRow(fresh));
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Không thể tải chi tiết danh mục bài viết.'
      );
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const closeDetailModal = useCallback(() => {
    setDetailOpen(false);
    setDetailItem(null);
    setDetailLoading(false);
  }, []);

  const submitForm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = form.name.trim();
    const finalSlug = form.slug.trim() || slugifyCategory(trimmedName);

    if (!trimmedName) {
      setError(
        activeTab === 'categories'
          ? 'Vui lòng nhập tên danh mục bài viết.'
          : 'Vui lòng nhập tên thẻ.'
      );
      return;
    }

    try {
      setSaving(true);
      setError('');

      if (activeTab === 'categories') {
        if (editingItem) {
          await categoryService.updateCategory(editingItem.id, {
            categoryName: trimmedName,
          });
          toast.success('Đã cập nhật danh mục bài viết.');
        } else {
          await categoryService.createCategory({
            categoryName: trimmedName,
            slug: finalSlug,
          });
          toast.success('Đã thêm danh mục bài viết.');
        }
      } else {
        await tagService.createTag({
          tagName: trimmedName,
          slug: finalSlug,
        });
        toast.success('Đã thêm thẻ từ khóa.');
      }

      closeFormModal();
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không thể lưu dữ liệu.');
    } finally {
      setSaving(false);
    }
  };

  const deleteSelectedItems = async (ids: number[]): Promise<PostCategoryBulkResult | null> => {
    const uniqueIds = Array.from(new Set(ids));
    if (uniqueIds.length === 0 || saving) return null;

    setSaving(true);
    setError('');
    try {
      const results: PromiseSettledResult<number>[] = [];
      for (let offset = 0; offset < uniqueIds.length; offset += BULK_DELETE_CONCURRENCY) {
        const batch = uniqueIds.slice(offset, offset + BULK_DELETE_CONCURRENCY);
        results.push(
          ...(await Promise.allSettled(
            batch.map(async (id) => {
              if (activeTab === 'categories') {
                await categoryService.deleteCategory(id);
              } else {
                await tagService.deleteTag(id);
              }
              return id;
            })
          ))
        );
      }

      const succeededIds = results.flatMap((result) =>
        result.status === 'fulfilled' ? [result.value] : []
      );
      const failed = results.length - succeededIds.length;
      const targetLabel = activeTab === 'categories' ? 'danh mục bài viết' : 'thẻ từ khóa';

      if (succeededIds.length > 0) {
        await load();
      }

      if (failed === 0) {
        toast.success(`Đã xóa ${succeededIds.length} ${targetLabel}.`);
      } else if (succeededIds.length === 0) {
        toast.error(`Không thể xóa ${failed} ${targetLabel} đã chọn. Vui lòng thử lại.`);
      } else {
        toast.error(
          `Đã xóa ${succeededIds.length} ${targetLabel}; ${failed} mục thất bại. Vui lòng kiểm tra và thử lại.`
        );
      }

      return { succeededIds, failed };
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không thể xóa mục đã chọn.');
      return null;
    } finally {
      setSaving(false);
    }
  };

  return {
    activeTab,
    categories,
    tags,
    filteredItems,
    paginatedItems,
    totalPages,
    filterValues,
    page,
    pageSize,
    loading,
    saving,
    error,
    formOpen,
    editingItem,
    form,
    detailOpen,
    detailLoading,
    detailItem,
    setPage,
    setPageSize,
    selectTab,
    updateFilter,
    submitSearch,
    resetFilters,
    load,
    openCreateModal,
    openEditModal,
    closeFormModal,
    updateForm,
    submitForm,
    openDetailModal,
    closeDetailModal,
    deleteSelectedItems,
  };
}
