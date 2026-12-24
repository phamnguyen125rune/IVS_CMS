'use client';

import { useCallback, useEffect, useState } from 'react';
import { useToast } from '@/components/ui';
import { projectCategoryService, projectService } from '@/services/project.service';
import type { ProjectCategoryRecord, ProjectRecord } from '@/types/project.type';
import type { ProjectPermissions } from './useProjectPermissions';

export type ProjectStatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';
export type ProjectFeaturedFilter = 'ALL' | 'FEATURED' | 'NORMAL';

const PAGE_SIZE = 10;

export function useProjectList(perms: ProjectPermissions, permsLoaded: boolean) {
  const toast = useToast();

  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [categoryRecords, setCategoryRecords] = useState<ProjectCategoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<ProjectStatusFilter>('ALL');
  const [featuredFilter, setFeaturedFilter] = useState<ProjectFeaturedFilter>('ALL');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const fetchData = useCallback(async () => {
    if (!permsLoaded || !perms.view) {
      if (permsLoaded) setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const isActive =
        statusFilter === 'ACTIVE' ? true : statusFilter === 'INACTIVE' ? false : undefined;
      const isFeatured =
        featuredFilter === 'FEATURED' ? true : featuredFilter === 'NORMAL' ? false : undefined;

      const [listRes, catRes] = await Promise.all([
        projectService.getAllProjects({
          search: search.trim() || undefined,
          category: categoryFilter !== 'ALL' ? categoryFilter : undefined,
          isActive,
          isFeatured,
          page,
          size: PAGE_SIZE,
        }),
        projectCategoryService.getAllCategories().catch(() => null),
      ]);

      if (listRes) {
        setProjects(listRes.result || []);
        setTotalPages(Math.max(1, listRes.meta?.pages || 1));
        setTotalCount(listRes.meta?.total || 0);
      }
      if (Array.isArray(catRes)) {
        setCategoryRecords(catRes);
        if (
          categoryFilter !== 'ALL' &&
          !catRes.some((c) => c.categoryName === categoryFilter)
        ) {
          setCategoryFilter('ALL');
          setPage(1);
        }
      }
    } catch {
      toast.error('Không thể tải danh sách dự án.');
    } finally {
      setLoading(false);
    }
  }, [permsLoaded, perms.view, search, categoryFilter, statusFilter, featuredFilter, page, toast]);

  useEffect(() => {
    const timer = window.setTimeout(() => void fetchData(), 250);
    return () => window.clearTimeout(timer);
  }, [fetchData]);

  const deleteProject = useCallback(
    async (project: ProjectRecord) => {
      try {
        setBusy(true);
        await projectService.deleteProject(project.projectId);
        toast.success('Đã xóa dự án.');
        if (projects.length === 1 && page > 1) {
          setPage((p) => p - 1);
        } else {
          await fetchData();
        }
        return true;
      } catch {
        toast.error('Không thể xóa dự án.');
        return false;
      } finally {
        setBusy(false);
      }
    },
    [fetchData, page, projects.length, toast]
  );

  const categoryOptions = categoryRecords.map((c) => c.categoryName);

  return {
    projects,
    categoryRecords,
    categoryOptions,
    loading,
    busy,
    setBusy,
    search,
    setSearch,
    categoryFilter,
    setCategoryFilter,
    statusFilter,
    setStatusFilter,
    featuredFilter,
    setFeaturedFilter,
    page,
    setPage,
    totalPages,
    totalCount,
    fetchData,
    deleteProject,
  };
}
