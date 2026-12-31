import { apiFetch } from '@/utils/api-client';
import type {
  PaginatedResponse,
  PostReviewRecord,
  PostStatus,
  ReqPostCreateDTO,
  ReqPostFilterDTO,
  ReqPostReviewDTO,
  ReqPostUpdateDTO,
  ResPostDTO,
  ResPostListDTO,
  ResPostReviewDTO,
} from '@/types/post.type';

export class PostService {
  getPosts(
    filter: ReqPostFilterDTO = {},
    page = 1,
    size = 10
  ): Promise<PaginatedResponse<ResPostListDTO>> {
    const params = new URLSearchParams({ page: String(page), size: String(size) });

    if (filter.keyword?.trim()) params.set('keyword', filter.keyword.trim());
    if (filter.title?.trim()) params.set('title', filter.title.trim());
    if (filter.status) params.set('status', filter.status);
    if (filter.reviewAction) params.set('reviewAction', filter.reviewAction);
    if (filter.categoryId) params.set('categoryId', String(filter.categoryId));
    if (filter.authorName?.trim()) params.set('authorName', filter.authorName.trim());
    if (filter.fromDate) params.set('fromDate', filter.fromDate);
    if (filter.toDate) params.set('toDate', filter.toDate);

    return apiFetch<PaginatedResponse<ResPostListDTO>>(`/api/v1/posts?${params.toString()}`);
  }

  getPublicPosts(
    filter: Omit<ReqPostFilterDTO, 'status' | 'authorName' | 'fromDate' | 'toDate'> = {},
    page = 1,
    size = 10
  ): Promise<PaginatedResponse<ResPostListDTO>> {
    const params = new URLSearchParams({ page: String(page), size: String(size) });
    if (filter.keyword?.trim()) params.set('keyword', filter.keyword.trim());
    if (filter.categoryId) params.set('categoryId', String(filter.categoryId));
    return apiFetch<PaginatedResponse<ResPostListDTO>>(`/api/v1/posts/public?${params.toString()}`);
  }

  private async fetchAllExcludingCategory(
    fetchPage: (page: number, size: number) => Promise<PaginatedResponse<ResPostListDTO>>,
    excludedCategoryId: number,
    page: number,
    size: number
  ): Promise<PaginatedResponse<ResPostListDTO>> {
    // The current BE supports category inclusion but not category exclusion.
    // Fetch remaining chunks in parallel, preserve page order, exclude category, then paginate on FE.
    const chunkSize = 100;
    const first = await fetchPage(1, chunkSize);
    const totalPages = first.meta?.pages ?? 1;

    const restPages =
      totalPages > 1
        ? await Promise.all(
            Array.from({ length: totalPages - 1 }, (_, i) => fetchPage(i + 2, chunkSize))
          )
        : [];

    const filtered = [first, ...restPages]
      .flatMap((res) => res.result || [])
      .filter((post) => post.category?.id !== excludedCategoryId);

    const total = filtered.length;
    const pages = total === 0 ? 0 : Math.ceil(total / size);
    const start = (page - 1) * size;

    return {
      meta: { page, pageSize: size, pages, total },
      result: filtered.slice(start, start + size),
    };
  }

  async getPostsExcludingCategory(
    filter: ReqPostFilterDTO,
    excludedCategoryId: number,
    page = 1,
    size = 10
  ): Promise<PaginatedResponse<ResPostListDTO>> {
    if (filter.categoryId) {
      if (filter.categoryId === excludedCategoryId) {
        return {
          meta: { page, pageSize: size, pages: 0, total: 0 },
          result: [],
        };
      }
      return this.getPosts(filter, page, size);
    }

    return this.fetchAllExcludingCategory(
      (currentPage, chunkSize) => this.getPosts(filter, currentPage, chunkSize),
      excludedCategoryId,
      page,
      size
    );
  }

  getPostById(id: number): Promise<ResPostDTO> {
    return apiFetch<ResPostDTO>(`/api/v1/posts/${id}`);
  }

  getPostBySlug(slug: string): Promise<ResPostDTO> {
    return apiFetch<ResPostDTO>(`/api/v1/posts/slug/${encodeURIComponent(slug)}`);
  }

  getPublicPostBySlug(slug: string): Promise<ResPostDTO> {
    return apiFetch<ResPostDTO>(`/api/v1/posts/public/slug/${encodeURIComponent(slug)}`);
  }

  async getPublicPostsExcludingCategory(
    filter: Omit<ReqPostFilterDTO, 'status' | 'authorName' | 'fromDate' | 'toDate'>,
    excludedCategoryId: number,
    page = 1,
    size = 10
  ): Promise<PaginatedResponse<ResPostListDTO>> {
    if (filter.categoryId) {
      if (filter.categoryId === excludedCategoryId) {
        return { meta: { page, pageSize: size, pages: 0, total: 0 }, result: [] };
      }
      return this.getPublicPosts(filter, page, size);
    }

    return this.fetchAllExcludingCategory(
      (currentPage, chunkSize) => this.getPublicPosts(filter, currentPage, chunkSize),
      excludedCategoryId,
      page,
      size
    );
  }

  createPost(payload: ReqPostCreateDTO): Promise<ResPostDTO> {
    return apiFetch<ResPostDTO>('/api/v1/posts', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  updatePost(id: number, payload: ReqPostUpdateDTO): Promise<ResPostDTO> {
    return apiFetch<ResPostDTO>(`/api/v1/posts/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  deletePosts(ids: number[]): Promise<void> {
    return apiFetch<void>('/api/v1/posts', {
      method: 'DELETE',
      body: JSON.stringify({ ids }),
    });
  }

  changeStatuses(ids: number[], status: PostStatus, withdrawReason?: string): Promise<void> {
    return apiFetch<void>('/api/v1/posts/status', {
      method: 'PUT',
      body: JSON.stringify({
        ids,
        status,
        ...(withdrawReason !== undefined ? { withdrawReason } : {}),
      }),
    });
  }

  reviewPosts(ids: number[], payload: ReqPostReviewDTO): Promise<PostReviewRecord[]> {
    return apiFetch<PostReviewRecord[]>('/api/v1/posts/reviews', {
      method: 'POST',
      body: JSON.stringify({ ids, ...payload }),
    });
  }

  getPostReviews(postId: number): Promise<ResPostReviewDTO[]> {
    return apiFetch<ResPostReviewDTO[]>(`/api/v1/posts/${postId}/reviews`);
  }
}

export const postService = new PostService();
