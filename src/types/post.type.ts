export type PostStatus =
  'PENDING' | 'DRAFT' | 'REJECTED' | 'DELETED' | 'APPROVED' | 'PUBLISHED' | 'UNPUBLISHED';

export interface TagInfo {
  id: number;
  name: string;
  slug: string;
}

export interface MediaInfo {
  id: number;
  filePath: string;
  fileType: string;
  altText?: string;
}

export interface CategoryInfo {
  id: number;
  name: string;
}

export interface AuthorInfo {
  id: number;
  name: string;
}

export interface PostMetadata {
  title?: string;
  description?: string;
  canonicalUrl?: string;
  robots?: string;
  openGraph?: {
    title?: string;
    description?: string;
    imageUrl?: string;
  };
}

export interface ResPostDTO {
  id: number;
  title: string;
  slug: string;
  summary?: string;
  content: string;
  status: PostStatus;
  withdrawReason?: string | null;
  category?: CategoryInfo;
  author?: AuthorInfo;
  approvedBy?: AuthorInfo | null;
  updatedBy?: AuthorInfo | null;
  publishedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  metadata?: PostMetadata;
  featuredMediaId?: number | null;
  ogImageId?: number | null;
  allowComments?: boolean;
  tags?: TagInfo[];
  mediaList?: MediaInfo[];
  latestReview?: ResPostReviewDTO | null;
  reviews?: ResPostReviewDTO[];
}

export interface ResPostListDTO {
  id: number;
  title: string;
  slug: string;
  summary?: string;
  status: PostStatus;
  withdrawReason?: string | null;
  category?: CategoryInfo;
  author?: AuthorInfo;
  approvedBy?: AuthorInfo | null;
  updatedBy?: AuthorInfo | null;
  featuredMedia?: string;
  allowComments?: boolean;
  publishedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  latestReview?: ResPostReviewDTO | null;
}

export interface ReqPostCreateDTO {
  title: string;
  slug: string;
  summary?: string;
  content: string;
  metaTitle?: string;
  metaDescription?: string;
  canonicalUrl?: string;
  isIndexable?: boolean;
  isFollowable?: boolean;
  ogTitle?: string;
  ogDescription?: string;
  ogImageId?: number | null;
  featuredMediaId?: number | null;
  categoryId: number;
  publishedAt?: string;
  tagIds?: number[];
  mediaIds?: number[];
  allowComments?: boolean;
  status?: 'DRAFT' | 'PENDING';
}

export type ReqPostUpdateDTO = ReqPostCreateDTO;

export interface ReqPostFilterDTO {
  keyword?: string;
  title?: string;
  status?: PostStatus | '';
  reviewAction?: PostReviewAction | 'ALL' | '';
  categoryId?: number;
  authorName?: string;
  fromDate?: string;
  toDate?: string;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  pages: number;
  total: number;
}

export interface PaginatedResponse<T> {
  meta: PaginationMeta;
  result: T[];
}

export type PostReviewAction = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface ReqPostReviewDTO {
  action: PostReviewAction;
  comment?: string;
  publishImmediately?: boolean;
}

export interface PostReviewRecord {
  reviewId: number;
  postId: number;
  reviewerId?: number;
  action: PostReviewAction;
  comment?: string;
  createdAt: string;
  updatedAt?: string;
  updatedBy?: number;
}

export interface ResPostReviewDTO {
  reviewId: number;
  postId: number;
  action: PostReviewAction;
  comment?: string;
  createdAt: string;
  reviewerId?: number;
  reviewerName?: string;
  reviewer?: {
    id: number;
    fullName: string;
    avatarUrl?: string;
  };
  updatedAt?: string;
}
