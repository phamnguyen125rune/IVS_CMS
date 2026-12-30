import type { BadgeVariant } from '@/components/ui';
import type { PostReviewAction, ResPostReviewDTO } from '@/types/post.type';

export type ReviewTab = Extract<PostReviewAction, 'PENDING' | 'APPROVED' | 'REJECTED'>;
export type OpenModal = 'preview' | 'reject' | null;

export const BULK_REVIEW_CONCURRENCY = 10;

export const REVIEW_TABS: Array<{ key: ReviewTab; label: string }> = [
  { key: 'PENDING', label: 'Chờ duyệt' },
  { key: 'APPROVED', label: 'Đã duyệt' },
  { key: 'REJECTED', label: 'Từ chối' },
];

export const REVIEW_ACTION_LABEL: Record<PostReviewAction, string> = {
  PENDING: 'Chờ duyệt',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Từ chối',
};

export const REVIEW_BADGE_VARIANTS: Record<PostReviewAction, BadgeVariant> = {
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'error',
};

export function reviewerName(review?: ResPostReviewDTO | null) {
  return review?.reviewerName || review?.reviewer?.fullName || '—';
}
