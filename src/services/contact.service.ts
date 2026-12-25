import { apiFetch } from '@/utils/api-client';
import type {
  FormDetailFormData,
  FormDetailPaginationResponse,
  SingleFormDetailResponse,
  SingleFormCategoryResponse,
  FormCategoryListResponse,
  JobApplicationCategoryListResponse,
  JobApplicationPaginationResponse,
  SingleJobApplicationResponse,
} from '@/types/contact.type';

export const FormDetailService = {
  // 1. Gửi form liên hệ từ phía khách hàng
  submitForm: (data: Omit<FormDetailFormData, 'consent'> & { captchaToken?: string }) => {
    return apiFetch('/api/v1/form-details', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // 2. Lấy danh sách liên hệ
  getFormDetails: (page: number, size: number, status: string, search: string) => {
    const queryParams = new URLSearchParams({
      page: page.toString(),
      size: size.toString(),
      status,
      ...(search.trim() ? { search: search.trim() } : {}),
    });
    return apiFetch<FormDetailPaginationResponse>(`/api/v1/form-details?${queryParams.toString()}`);
  },

  // 3. Lấy chi tiết một liên hệ
  getFormDetailById: (id: number) => {
    return apiFetch<SingleFormDetailResponse>(`/api/v1/form-details/${id}`);
  },

  // 4. Xóa liên hệ
  deleteFormDetail: (id: number) => {
    return apiFetch(`/api/v1/form-details/${id}`, {
      method: 'DELETE',
    });
  },

  // 5. Cập nhật trạng thái, có thể đính kèm ảnh minh chứng khi phản hồi
  updateFormDetailStatus: (id: number, status: string, replyImage?: File | null) => {
    const body = new FormData();
    body.append('status', status);
    if (replyImage) {
      body.append('file', replyImage);
    }

    return apiFetch<SingleFormDetailResponse>(`/api/v1/form-details/${id}/status`, {
      method: 'PATCH',
      body,
    });
  },

  // 6. Lấy danh sách Danh mục Form dùng cho Dropdown
  getAllCategories: () => {
    return apiFetch<FormCategoryListResponse>('/api/v1/form-categories');
  },

  // Thêm danh mục mới
  createCategory: (categoryName: string) => {
    return apiFetch<SingleFormCategoryResponse>('/api/v1/form-categories', {
      method: 'POST',
      body: JSON.stringify({ categoryName }),
    });
  },

  // Sửa danh mục
  updateCategory: (id: number, categoryName: string) => {
    return apiFetch<SingleFormCategoryResponse>(`/api/v1/form-categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ categoryName }),
    });
  },

  // Xóa danh mục
  deleteCategory: (id: number) => {
    return apiFetch(`/api/v1/form-categories/${id}`, {
      method: 'DELETE',
    });
  },

  getJobApplicationCategories: () => {
    return apiFetch<JobApplicationCategoryListResponse>('/api/v1/job-application-categories');
  },

  createJobApplicationCategory: (categoryName: string) => {
    return apiFetch('/api/v1/job-application-categories', {
      method: 'POST',
      body: JSON.stringify({ categoryName }),
    });
  },

  updateJobApplicationCategory: (id: number, categoryName: string) => {
    return apiFetch(`/api/v1/job-application-categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ categoryName }),
    });
  },

  deleteJobApplicationCategory: (id: number) => {
    return apiFetch(`/api/v1/job-application-categories/${id}`, {
      method: 'DELETE',
    });
  },

  submitJobApplication: (data: Record<string, string | boolean>, cv: File) => {
    const body = new FormData();
    Object.entries(data).forEach(([key, value]) => body.append(key, String(value)));
    body.append('cv', cv);
    return apiFetch('/api/v1/job-applications', { method: 'POST', body });
  },

  getJobApplications: (params: {
    page: number;
    size: number;
    search?: string;
    status?: string;
    position?: string;
    fromDate?: string;
    toDate?: string;
  }) => {
    const query = new URLSearchParams({
      page: String(params.page),
      size: String(params.size),
      status: params.status || 'ALL',
    });
    if (params.search) query.set('search', params.search);
    if (params.position) query.set('position', params.position);
    if (params.fromDate) query.set('fromDate', params.fromDate);
    if (params.toDate) query.set('toDate', params.toDate);
    return apiFetch<JobApplicationPaginationResponse>(
      `/api/v1/job-applications?${query.toString()}`
    );
  },

  getJobApplicationById: (id: number) =>
    apiFetch<SingleJobApplicationResponse>(`/api/v1/job-applications/${id}`),
  updateJobApplicationStatus: (id: number, status: string, replyMessage?: string) => {
    const query = new URLSearchParams({ status });
    if (replyMessage) query.set('replyMessage', replyMessage);
    return apiFetch<SingleJobApplicationResponse>(
      `/api/v1/job-applications/${id}/status?${query.toString()}`,
      { method: 'PATCH' }
    );
  },
  deleteJobApplication: (id: number) =>
    apiFetch(`/api/v1/job-applications/${id}`, { method: 'DELETE' }),
};
