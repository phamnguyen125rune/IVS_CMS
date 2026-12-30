/* eslint-disable @next/next/no-img-element */

import { Badge, Button, Modal, Skeleton, SkeletonGroup } from '@/components/ui';
import { LIST_BUTTON_STYLES } from '@/components/admin/list-management/button-colors';
import { formatPostDateTime } from '@/features/posts/shared/utils/post-view';
import type { ResPostDTO, ResPostListDTO, ResPostReviewDTO } from '@/types/post.type';
import { sanitizeHtmlContent } from '@/utils/sanitize';

import {
  REVIEW_ACTION_LABEL,
  REVIEW_BADGE_VARIANTS,
  reviewerName,
  type ReviewTab,
} from '../postApproval.constants';

interface PostApprovalPreviewModalProps {
  open: boolean;
  loading: boolean;
  busy: boolean;
  post: ResPostListDTO | ResPostDTO | null;
  reviewHistory: ResPostReviewDTO[];
  activeTab: ReviewTab;
  canViewHistory: boolean;
  canReview: boolean;
  canPublish: boolean;
  canReject: boolean;
  onClose: () => void;
  onApprove: (post: ResPostListDTO | ResPostDTO) => Promise<void>;
  onApproveAndPublish: (post: ResPostListDTO) => void;
  onReject: (post: ResPostListDTO | ResPostDTO) => void;
}

export default function PostApprovalPreviewModal({
  open,
  loading,
  busy,
  post,
  reviewHistory,
  activeTab,
  canViewHistory,
  canReview,
  canPublish,
  canReject,
  onClose,
  onApprove,
  onApproveAndPublish,
  onReject,
}: PostApprovalPreviewModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Chi tiết bài viết và lịch sử kiểm duyệt"
      size="xl"
      footer={
        <Button type="button" variant="outline" size="compact" onClick={onClose}>
          Đóng
        </Button>
      }
    >
      {loading ? (
        <PostApprovalDetailSkeleton />
      ) : (
        post && (
          <div className="space-y-6">
            <section>
              <h3 className="text-xl font-bold text-text">{post.title}</h3>
              {'summary' in post && post.summary && (
                <p className="mt-2 text-sm text-text-secondary">{post.summary}</p>
              )}
              {'mediaList' in post && post.mediaList?.[0]?.filePath && (
                <img
                  src={post.mediaList[0].filePath}
                  alt=""
                  className="mt-4 max-h-72 w-full rounded-xl object-cover"
                />
              )}
              <p className="mt-3 text-xs text-text-muted">
                {post.category?.name || '—'} · {post.author?.name || '—'}
              </p>
              {'tags' in post && post.tags && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {post.tags.map((tag) => (
                    <Badge key={tag.id} size="sm">
                      {tag.name}
                    </Badge>
                  ))}
                </div>
              )}
              {'content' in post && (
                <article
                  className="prose mt-5 max-w-none border-t border-border pt-5"
                  dangerouslySetInnerHTML={{
                    __html: sanitizeHtmlContent(post.content || ''),
                  }}
                />
              )}
            </section>

            {canViewHistory && (
              <section>
                <h3 className="mb-4 font-semibold text-text">Lịch sử kiểm duyệt</h3>
                {reviewHistory.length ? (
                  <ol className="space-y-4 border-l border-border pl-5">
                    {reviewHistory.map((review) => (
                      <li key={review.reviewId} className="relative">
                        <span
                          className="absolute -left-[25px] top-1 h-3 w-3 rounded-full border-2 border-surface"
                          style={{
                            background:
                              review.action === 'APPROVED'
                                ? 'var(--success)'
                                : review.action === 'REJECTED'
                                  ? 'var(--error)'
                                  : 'var(--warning)',
                          }}
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={REVIEW_BADGE_VARIANTS[review.action]}>
                            {REVIEW_ACTION_LABEL[review.action]}
                          </Badge>
                          <span className="text-sm font-medium text-text">
                            {reviewerName(review)}
                          </span>
                          <time className="text-xs text-text-muted">
                            {formatPostDateTime(review.createdAt)}
                          </time>
                        </div>
                        {review.comment && (
                          <p className="mt-2 whitespace-pre-wrap text-sm text-text-secondary">
                            {review.comment}
                          </p>
                        )}
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-sm text-text-muted">Chưa có lịch sử kiểm duyệt.</p>
                )}
              </section>
            )}

            {canReview && (activeTab === 'PENDING' || canReject) && (
              <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
                {activeTab === 'PENDING' && (
                  <>
                    <Button
                      size="compact"
                      loading={busy}
                      onClick={() => void onApprove(post)}
                      style={LIST_BUTTON_STYLES.success}
                      className="hover:brightness-90"
                    >
                      Duyệt bài viết
                    </Button>
                    {canPublish && (
                      <Button
                        size="compact"
                        disabled={busy}
                        onClick={() => onApproveAndPublish(post as ResPostListDTO)}
                        style={LIST_BUTTON_STYLES.primary}
                        className="hover:brightness-90"
                      >
                        Duyệt & xuất bản ngay
                      </Button>
                    )}
                  </>
                )}
                {canReject && (
                  <Button
                    size="compact"
                    variant="danger"
                    disabled={busy}
                    onClick={() => onReject(post)}
                    style={LIST_BUTTON_STYLES.danger}
                    className="hover:brightness-90"
                  >
                    Từ chối bài viết
                  </Button>
                )}
              </div>
            )}
          </div>
        )
      )}
    </Modal>
  );
}

function PostApprovalDetailSkeleton() {
  return (
    <SkeletonGroup
      label="Đang tải chi tiết bài viết và lịch sử kiểm duyệt..."
      className="space-y-6"
    >
      <div>
        <div className="flex h-7 items-center">
          <Skeleton className="h-5 w-2/3 rounded-md" />
        </div>
        <div className="mt-2 flex h-5 items-center">
          <Skeleton className="h-4 w-5/6 rounded-md" />
        </div>
        <Skeleton variant="block" className="mt-4 h-56 w-full" />
        <div className="mt-3 flex h-4 items-center">
          <Skeleton className="h-3 w-48" />
        </div>
      </div>

      <div className="border-t border-border pt-5">
        <div className="mb-4 flex h-6 items-center">
          <Skeleton className="h-4 w-40 rounded-md" />
        </div>
        <div className="space-y-4 border-l border-border pl-5">
          {Array.from({ length: 2 }, (_, index) => (
            <div key={index} className="space-y-2">
              <div className="flex items-center gap-2">
                <Skeleton className="h-5 w-20 rounded-full" />
                <Skeleton className="h-4 w-32" />
              </div>
              <Skeleton className="h-4 w-3/4" />
            </div>
          ))}
        </div>
      </div>
    </SkeletonGroup>
  );
}
