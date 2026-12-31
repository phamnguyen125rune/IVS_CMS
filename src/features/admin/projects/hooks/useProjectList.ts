'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useToast } from '@/components/ui';
import { projectCategoryService, projectService } from '@/services/project.service';
import type {
  ProjectCategoryRecord,
  ProjectRecord,
  ReqProjectCategoryDTO,
} from '@/types/project.type';
import type { ProjectPermissions } from './useProjectPermissions';

export type ProjectManagementTab = 'projects' | 'categories';
export type ProjectStatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';
export type ProjectFeaturedFilter = 'ALL' | 'FEATURED' | 'NORMAL';

export interface ProjectListFilters extends Record<string, string> {
  search: string;
  category: string;
  status: string;
  featured: string;
}

export interface ProjectCategoryFilters extends Record<string, string> {
  name: string;
  slug: string;
  status: string;
}

export interface ProjectBulkResult {
  succeededIds: number[];
  failed: number;
}

const DEFAULT_PAGE_SIZE = 10;
const BULK_CONCURRENCY = 10;

const EMPTY_PROJECT_FILTERS: ProjectListFilters = {
  search: '',
  category: 'ALL',
  status: 'ALL',
  featured: 'ALL',
};

const EMPTY_CATEGORY_FILTERS: ProjectCategoryFilters = {
  name: '',
  slug: '',
  status: 'ALL',
};

export function useProjectList(perms: ProjectPermissions, permsLoaded: boolean) {
  const toast = useToast();

  const [activeTab, setActiveTab] = useState<ProjectManagementTab>('projects');
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [categoryRecords, setCategoryRecords] = useState<ProjectCategoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [projectFilterValues, setProjectFilterValues] =
    useState<ProjectListFilters>(EMPTY_PROJECT_FILTERS);
  const [appliedProjectFilters, setAppliedProjectFilters] =
    useState<ProjectListFilters>(EMPTY_PROJECT_FILTERS);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSizeState] = useState(DEFAULT_PAGE_SIZE);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [categoryFilterValues, setCategoryFilterValues] =
    useState<ProjectCategoryFilters>(EMPTY_CATEGORY_FILTERS);
  const [appliedCategoryFilters, setAppliedCategoryFilters] =
    useState<ProjectCategoryFilters>(EMPTY_CATEGORY_FILTERS);
  const [categoryPage, setCategoryPage] = useState(1);
  const [categoryPageSize, setCategoryPageSizeState] = useState(DEFAULT_PAGE_SIZE);

  const fetchData = useCallback(async () => {
    if (!permsLoaded || !perms.view) {
      if (permsLoaded) setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const isActive =
        appliedProjectFilters.status === 'ACTIVE'
          ? true
          : appliedProjectFilters.status === 'INACTIVE'
            ? false
            : undefined;
      const isFeatured =
        appliedProjectFilters.featured === 'FEATURED'
          ? true
          : appliedProjectFilters.featured === 'NORMAL'
            ? false
            : undefined;

      const [listRes, catRes] = await Promise.all([
        projectService.getAllProjects({
          search: appliedProjectFilters.search.trim() || undefined,
          category:
            appliedProjectFilters.category !== 'ALL' ? appliedProjectFilters.category : undefined,
          isActive,
          isFeatured,
          page,
          size: pageSize,
        }),
        projectCategoryService.getAllCategories().catch(() => null),
      ]);

      if (listRes) {
        const serverPageSize = listRes.meta?.pageSize;
        if (serverPageSize && serverPageSize > 0 && serverPageSize !== pageSize) {
          setPageSizeState(serverPageSize);
          setPage(1);
          return;
        }
        setProjects(listRes.result || []);
        setTotalPages(Math.max(1, listRes.meta?.pages || 1));
        setTotalCount(listRes.meta?.total || 0);
      }
      if (Array.isArray(catRes)) {
        setCategoryRecords(catRes);
        if (
          appliedProjectFilters.category !== 'ALL' &&
          !catRes.some((c) => c.categoryName === appliedProjectFilters.category)
        ) {
          setAppliedProjectFilters((prev) => ({ ...prev, category: 'ALL' }));
          setProjectFilterValues((prev) => ({ ...prev, category: 'ALL' }));
          setPage(1);
        }
      }
    } catch {
      toast.error('Không thể tải danh sách dự án.');
    } finally {
      setLoading(false);
    }
  }, [permsLoaded, perms.view, appliedProjectFilters, page, pageSize, toast]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const filteredCategories = useMemo(() => {
    const keywordName = appliedCategoryFilters.name.trim().toLowerCase();
    const keywordSlug = appliedCategoryFilters.slug.trim().toLowerCase();

    return categoryRecords.filter((cat) => {
      const matchesName = !keywordName || cat.categoryName.toLowerCase().includes(keywordName);
      const matchesSlug = !keywordSlug || (cat.slug || '').toLowerCase().includes(keywordSlug);
      const matchesStatus =
        appliedCategoryFilters.status === 'ALL' ||
        (appliedCategoryFilters.status === 'ACTIVE' ? cat.isActive : !cat.isActive);
      return matchesName && matchesSlug && matchesStatus;
    });
  }, [appliedCategoryFilters, categoryRecords]);

  const categoryTotalPages = Math.max(1, Math.ceil(filteredCategories.length / categoryPageSize));
  const paginatedCategories = useMemo(() => {
    const start = (categoryPage - 1) * categoryPageSize;
    return filteredCategories.slice(start, start + categoryPageSize);
  }, [filteredCategories, categoryPage, categoryPageSize]);

  useEffect(() => {
    if (categoryPage > categoryTotalPages) setCategoryPage(categoryTotalPages);
  }, [categoryPage, categoryTotalPages]);

  const updateProjectFilter = useCallback((name: string, value: string) => {
    setProjectFilterValues((current) => ({ ...current, [name]: value }));
  }, []);

  const submitProjectSearch = useCallback(() => {
    setAppliedProjectFilters({ ...projectFilterValues });
    setPage(1);
  }, [projectFilterValues]);

  const resetProjectFilters = useCallback(() => {
    setProjectFilterValues(EMPTY_PROJECT_FILTERS);
    setAppliedProjectFilters(EMPTY_PROJECT_FILTERS);
    setPage(1);
  }, []);

  const setPageSize = useCallback((nextSize: number) => {
    setPageSizeState(nextSize);
    setPage(1);
  }, []);

  const updateCategoryFilter = useCallback((name: string, value: string) => {
    setCategoryFilterValues((current) => ({ ...current, [name]: value }));
  }, []);

  const submitCategorySearch = useCallback(() => {
    setAppliedCategoryFilters({ ...categoryFilterValues });
    setCategoryPage(1);
  }, [categoryFilterValues]);

  const resetCategoryFilters = useCallback(() => {
    setCategoryFilterValues(EMPTY_CATEGORY_FILTERS);
    setAppliedCategoryFilters(EMPTY_CATEGORY_FILTERS);
    setCategoryPage(1);
  }, []);

  const setCategoryPageSize = useCallback((nextSize: number) => {
    setCategoryPageSizeState(nextSize);
    setCategoryPage(1);
  }, []);

  const deleteSelectedProjects = useCallback(
    async (ids: number[]): Promise<ProjectBulkResult | null> => {
      const uniqueIds = Array.from(new Set(ids));
      if (uniqueIds.length === 0 || busy) return null;

      try {
        setBusy(true);
        const results = await runInBatches(uniqueIds, (id) => projectService.deleteProject(id));
        const succeededIds = results.flatMap((result) =>
          result.status === 'fulfilled' ? [result.value] : []
        );
        const failed = results.length - succeededIds.length;

        if (succeededIds.length > 0) {
          if (succeededIds.length >= projects.length && page > 1) {
            setPage((p) => Math.max(1, p - 1));
          } else {
            await fetchData();
          }
        }

        if (failed === 0) {
          toast.success(`Đã xóa ${succeededIds.length} dự án.`);
        } else if (succeededIds.length === 0) {
          toast.error(`Không thể xóa ${failed} dự án đã chọn. Vui lòng thử lại.`);
        } else {
          toast.error(
            `Đã xóa ${succeededIds.length} dự án; ${failed} dự án thất bại. Vui lòng kiểm tra và thử lại.`
          );
        }

        return { succeededIds, failed };
      } catch {
        toast.error('Không thể xóa dự án đã chọn.');
        return null;
      } finally {
        setBusy(false);
      }
    },
    [busy, fetchData, page, projects.length, toast]
  );

  const saveCategory = useCallback(
    async (payload: ReqProjectCategoryDTO, editingId: number | null) => {
      try {
        setBusy(true);
        if (editingId) {
          await projectCategoryService.updateCategory(editingId, payload);
          toast.success('Đã cập nhật lĩnh vực.');
        } else {
          await projectCategoryService.createCategory(payload);
          toast.success('Đã tạo lĩnh vực.');
        }
        await fetchData();
        return true;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Không thể lưu lĩnh vực.');
        return false;
      } finally {
        setBusy(false);
      }
    },
    [fetchData, toast]
  );

  const deleteSelectedCategories = useCallback(
    async (ids: number[]): Promise<ProjectBulkResult | null> => {
      const uniqueIds = Array.from(new Set(ids));
      if (uniqueIds.length === 0 || busy) return null;

      try {
        setBusy(true);
        const results = await runInBatches(uniqueIds, (id) =>
          projectCategoryService.deleteCategory(id)
        );
        const succeededIds = results.flatMap((result) =>
          result.status === 'fulfilled' ? [result.value] : []
        );
        const failed = results.length - succeededIds.length;

        if (succeededIds.length > 0) {
          await fetchData();
        }

        if (failed === 0) {
          toast.success(`Đã xóa ${succeededIds.length} lĩnh vực.`);
        } else if (succeededIds.length === 0) {
          toast.error(
            `Không thể xóa ${failed} lĩnh vực đã chọn (có thể vẫn còn dự án đang sử dụng).`
          );
        } else {
          toast.error(
            `Đã xóa ${succeededIds.length} lĩnh vực; ${failed} lĩnh vực thất bại. Vui lòng kiểm tra và thử lại.`
          );
        }

        return { succeededIds, failed };
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Không thể xóa lĩnh vực đã chọn.');
        return null;
      } finally {
        setBusy(false);
      }
    },
    [busy, fetchData, toast]
  );

  const categoryOptions = categoryRecords.map((c) => c.categoryName);

  return {
    activeTab,
    setActiveTab,
    projects,
    categoryRecords,
    categoryOptions,
    filteredCategories,
    paginatedCategories,
    loading,
    busy,
    projectFilterValues,
    updateProjectFilter,
    submitProjectSearch,
    resetProjectFilters,
    page,
    setPage,
    pageSize,
    setPageSize,
    totalPages,
    totalCount,
    categoryFilterValues,
    updateCategoryFilter,
    submitCategorySearch,
    resetCategoryFilters,
    categoryPage,
    setCategoryPage,
    categoryPageSize,
    setCategoryPageSize,
    categoryTotalPages,
    fetchData,
    deleteSelectedProjects,
    saveCategory,
    deleteSelectedCategories,
  };
}

async function runInBatches(ids: number[], task: (id: number) => Promise<unknown>) {
  const results: PromiseSettledResult<number>[] = [];
  for (let offset = 0; offset < ids.length; offset += BULK_CONCURRENCY) {
    const batch = ids.slice(offset, offset + BULK_CONCURRENCY);
    results.push(
      ...(await Promise.allSettled(
        batch.map(async (id) => {
          await task(id);
          return id;
        })
      ))
    );
  }
  return results;
}
