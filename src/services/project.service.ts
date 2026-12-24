import { apiFetch } from '@/utils/api-client';
import type {
  ProjectCategoryRecord,
  ProjectPaginationResult,
  ProjectRecord,
  ReqProjectCategoryDTO,
  ReqProjectDTO,
} from '@/types/project.type';

/** Matches post.service.ts — BE ProjectController returns DTOs directly (not wrapped in RestResponse). */
export const projectService = {
  /** Public: Lấy danh sách dự án đang hiển thị (phân trang, lọc lĩnh vực, nổi bật). */
  getPublicProjects(
    params: {
      search?: string;
      category?: string;
      featured?: boolean;
      page?: number;
      size?: number;
    } = {}
  ): Promise<ProjectPaginationResult> {
    const query = new URLSearchParams();
    if (params.search?.trim()) query.set('search', params.search.trim());
    if (params.category?.trim() && params.category !== 'Tất cả') {
      query.set('category', params.category.trim());
    }
    if (params.featured !== undefined) query.set('featured', String(params.featured));
    if (params.page !== undefined) query.set('page', String(params.page));
    if (params.size !== undefined) query.set('size', String(params.size));

    const qs = query.toString();
    return apiFetch<ProjectPaginationResult>(`/api/v1/projects/public${qs ? `?${qs}` : ''}`);
  },

  /** Public: Lấy danh sách lĩnh vực đang có dự án hiển thị. */
  getPublicCategories(): Promise<string[]> {
    return apiFetch<string[]>('/api/v1/projects/public/categories');
  },

  /** Public: Lấy chi tiết dự án theo slug hoặc ID. */
  getPublicProjectDetail(identifier: string): Promise<ProjectRecord> {
    return apiFetch<ProjectRecord>(`/api/v1/projects/public/${encodeURIComponent(identifier)}`);
  },

  /** Public: Lấy danh sách dự án tương tự. */
  getRelatedProjects(identifier: string, limit = 3): Promise<ProjectRecord[]> {
    return apiFetch<ProjectRecord[]>(
      `/api/v1/projects/public/${encodeURIComponent(identifier)}/related?limit=${limit}`
    );
  },

  /** Admin: Lấy danh sách tất cả dự án. */
  getAllProjects(
    params: {
      search?: string;
      category?: string;
      isActive?: boolean;
      isFeatured?: boolean;
      page?: number;
      size?: number;
    } = {}
  ): Promise<ProjectPaginationResult> {
    const query = new URLSearchParams();
    if (params.search?.trim()) query.set('search', params.search.trim());
    if (params.category?.trim() && params.category !== 'ALL') {
      query.set('category', params.category.trim());
    }
    if (params.isActive !== undefined) query.set('isActive', String(params.isActive));
    if (params.isFeatured !== undefined) query.set('isFeatured', String(params.isFeatured));
    if (params.page !== undefined) query.set('page', String(params.page));
    if (params.size !== undefined) query.set('size', String(params.size));

    const qs = query.toString();
    return apiFetch<ProjectPaginationResult>(`/api/v1/projects${qs ? `?${qs}` : ''}`);
  },

  /** Admin: Lấy toàn bộ lĩnh vực (bao gồm cả dự án đang ẩn). */
  getAllCategories(): Promise<string[]> {
    return apiFetch<string[]>('/api/v1/projects/categories');
  },

  /** Admin: Lấy chi tiết 1 dự án theo ID. */
  getProjectById(id: number): Promise<ProjectRecord> {
    return apiFetch<ProjectRecord>(`/api/v1/projects/${id}`);
  },

  /** Admin: Tạo dự án mới. */
  createProject(dto: ReqProjectDTO): Promise<ProjectRecord> {
    return apiFetch<ProjectRecord>('/api/v1/projects', {
      method: 'POST',
      body: JSON.stringify(dto),
    });
  },

  /** Admin: Cập nhật dự án (kèm contentJson). */
  updateProject(id: number, dto: ReqProjectDTO): Promise<ProjectRecord> {
    return apiFetch<ProjectRecord>(`/api/v1/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(dto),
    });
  },

  /** Admin: Xóa dự án. */
  deleteProject(id: number): Promise<void> {
    return apiFetch<void>(`/api/v1/projects/${id}`, {
      method: 'DELETE',
    });
  },
};

/** Admin & Public CRUD cho bảng `project_categories` riêng. */
export const projectCategoryService = {
  /** Public: Lấy các lĩnh vực đang hiển thị. */
  getPublicCategories(): Promise<ProjectCategoryRecord[]> {
    return apiFetch<ProjectCategoryRecord[]>('/api/v1/project-categories/public');
  },

  /** Admin: Lấy toàn bộ lĩnh vực kèm số lượng dự án đang dùng. */
  getAllCategories(): Promise<ProjectCategoryRecord[]> {
    return apiFetch<ProjectCategoryRecord[]>('/api/v1/project-categories');
  },

  /** Admin: Tạo lĩnh vực mới. */
  createCategory(dto: ReqProjectCategoryDTO): Promise<ProjectCategoryRecord> {
    return apiFetch<ProjectCategoryRecord>('/api/v1/project-categories', {
      method: 'POST',
      body: JSON.stringify(dto),
    });
  },

  /** Admin: Cập nhật lĩnh vực (tự đồng bộ tên sang các dự án đang gắn). */
  updateCategory(id: number, dto: ReqProjectCategoryDTO): Promise<ProjectCategoryRecord> {
    return apiFetch<ProjectCategoryRecord>(`/api/v1/project-categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(dto),
    });
  },

  /** Admin: Xóa lĩnh vực (bị chặn nếu còn dự án đang dùng). */
  deleteCategory(id: number): Promise<void> {
    return apiFetch<void>(`/api/v1/project-categories/${id}`, {
      method: 'DELETE',
    });
  },
};
