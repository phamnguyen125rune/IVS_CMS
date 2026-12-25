/* eslint-disable @next/next/no-img-element */
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle, Eye, Globe, Search, XCircle } from 'lucide-react';

import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Modal from '@/components/ui/Modal';
import { postService } from '@/services/post.service';
import type {
  PostReviewAction,
  ResPostDTO,
  ResPostListDTO,
  ResPostReviewDTO,
} from '@/types/post.type';
import { sanitizeHtmlContent } from '@/utils/sanitize';
import { formatPostDateTime } from '@/features/posts/shared/utils/post-view';

import { usePostPermissions } from '../posts/hooks/usePostPermissions';
import { POST_STATUS_CONFIG } from '../posts/post.constants';

type ReviewTab = Extract<PostReviewAction, 'PENDING' | 'APPROVED' | 'REJECTED'>;
type OpenModal = 'preview' | 'reject' | null;

const REVIEW_TABS: Array<{ value: ReviewTab; label: string }> = [
  { value: 'PENDING', label: 'Chờ duyệt' },
  { value: 'APPROVED', label: 'Đã duyệt' },
  { value: 'REJECTED', label: 'Từ chối' },
];

const REVIEW_ACTION_LABEL: Record<PostReviewAction, string> = {
  PENDING: 'Chờ duyệt',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Từ chối',
};

function reviewerName(review?: ResPostReviewDTO | null) {
  return review?.reviewerName || review?.reviewer?.fullName || '—';
}

export default function PostApproval() {
  const requestId = useRef(0);
  const {
    permissions,
    loading: permissionsLoading,
    error: permissionsError,
  } = usePostPermissions();
  const [posts, setPosts] = useState<ResPostListDTO[]>([]);
  const [activeTab, setActiveTab] = useState<ReviewTab>('PENDING');
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [openModal, setOpenModal] = useState<OpenModal>(null);
  const [selectedPost, setSelectedPost] = useState<ResPostListDTO | ResPostDTO | null>(null);
  const [reviewHistory, setReviewHistory] = useState<ResPostReviewDTO[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [rejectComment, setRejectComment] = useState('');
  const [rejectError, setRejectError] = useState('');
  const [publishConfirmation, setPublishConfirmation] = useState<ResPostListDTO | null>(null);
  const pageSize = 10;

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 3000);
  };

  const fetchPosts = useCallback(async () => {
    if (permissionsLoading || permissionsError || !permissions.reviewView) {
      setLoading(false);
      return;
    }
    const currentRequest = ++requestId.current;
    setLoading(true);
    setError('');
    try {
      const response = await postService.getPosts(
        {
          ...(activeTab === 'PENDING' ? { status: 'PENDING' } : { reviewAction: activeTab }),
          keyword: keyword.trim() || undefined,
        },
        page,
        pageSize
      );
      if (currentRequest !== requestId.current) return;
      const pages = response.meta?.pages || 0;
      if (pages > 0 && page > pages) {
        setPage(pages);
        return;
      }
      setPosts(response.result || []);
      setTotal(response.meta?.total || 0);
      setTotalPages(pages);
    } catch (reason) {
      if (currentRequest !== requestId.current) return;
      setPosts([]);
      setTotal(0);
      setTotalPages(0);
      setError(reason instanceof Error ? reason.message : 'Không thể tải danh sách kiểm duyệt.');
    } finally {
      if (currentRequest === requestId.current) setLoading(false);
    }
  }, [activeTab, keyword, page, permissions.reviewView, permissionsLoading, permissionsError]);

  useEffect(() => {
    const timer = window.setTimeout(() => void fetchPosts(), 300);
    return () => window.clearTimeout(timer);
  }, [fetchPosts]);

  const openPreview = async (post: ResPostListDTO) => {
    setOpenModal('preview');
    setSelectedPost(post);
    setReviewHistory([]);
    setDetailLoading(true);
    try {
      const [detail, reviews] = await Promise.all([
        postService.getPostById(post.id),
        permissions.reviewView ? postService.getPostReviews(post.id) : Promise.resolve([]),
      ]);
      setSelectedPost(detail);
      setReviewHistory(reviews);
    } catch (reason) {
      showToast(
        reason instanceof Error ? reason.message : 'Không thể tải chi tiết bài viết.',
        'error'
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const approve = async (post: ResPostListDTO, publishImmediately: boolean) => {
    setBusy(true);
    try {
      await postService.reviewPost(post.id, {
        action: 'APPROVED',
        comment: 'Bài viết đã được duyệt',
        publishImmediately,
      });
      setPublishConfirmation(null);
      showToast(
        publishImmediately ? 'Bài viết đã được duyệt và xuất bản.' : 'Bài viết đã được duyệt.',
        'success'
      );
      await fetchPosts();
    } catch (reason) {
      showToast(reason instanceof Error ? reason.message : 'Không thể duyệt bài viết.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const reject = async () => {
    const comment = rejectComment.trim();
    if (!selectedPost) return;
    if (!comment) {
      setRejectError('Vui lòng nhập lý do từ chối.');
      return;
    }
    setBusy(true);
    setRejectError('');
    try {
      await postService.reviewPost(selectedPost.id, { action: 'REJECTED', comment });
      setOpenModal(null);
      setSelectedPost(null);
      setRejectComment('');
      showToast('Bài viết đã bị từ chối.', 'success');
      await fetchPosts();
    } catch (reason) {
      showToast(reason instanceof Error ? reason.message : 'Không thể từ chối bài viết.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const startReject = (post: ResPostListDTO | ResPostDTO) => {
    setSelectedPost(post);
    setRejectComment('');
    setRejectError('');
    setOpenModal('reject');
  };

  const setTab = (tab: ReviewTab) => {
    setActiveTab(tab);
    setPage(1);
  };

  const currentStatus = selectedPost?.status;
  const canRejectSelected =
    permissions.reviewCreate &&
    (activeTab === 'PENDING' || (activeTab === 'APPROVED' && currentStatus === 'APPROVED'));

  return (
    <div className="relative p-6" style={{ color: 'var(--text)' }}>
      {toast && (
        <div
          role="status"
          className={`fixed right-5 top-5 z-[100] rounded-xl px-4 py-3 text-sm font-medium shadow-xl ${
            toast.type === 'success' ? 'bg-[var(--success)]' : 'bg-[var(--error)]'
          }`}
          style={{ color: 'var(--primary-foreground)' }}
        >
          {toast.message}
        </div>
      )}

      {(permissionsLoading || permissionsError) && (
        <div
          role={permissionsError ? 'alert' : 'status'}
          className="mb-4 rounded-xl p-4 text-sm"
          style={{
            background: permissionsError ? 'var(--error-light)' : 'var(--surface)',
            color: permissionsError ? 'var(--error)' : 'var(--text-secondary)',
          }}
        >
          {permissionsError || 'Đang xác minh quyền truy cập...'}
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="mb-4 flex justify-between rounded-xl p-4 text-sm"
          style={{ background: 'var(--error-light)', color: 'var(--error)' }}
        >
          <span>{error}</span>
          <button type="button" className="underline" onClick={() => void fetchPosts()}>
            Tải lại
          </button>
        </div>
      )}

      <header className="mb-6">
        <h1 className="font-display text-xl font-bold" style={{ color: 'var(--text)' }}>
          Quản lý kiểm duyệt
        </h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
          {total} bài viết phù hợp · trạng thái bài viết và kết quả kiểm duyệt được hiển thị riêng.
        </p>
      </header>

      {permissions.reviewView && !permissionsError ? (
        <>
          <div
            className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border p-4"
            style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
          >
            <div className="relative min-w-56 flex-1">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2"
                style={{ color: 'var(--text-muted)' }}
              />
              <input
                value={keyword}
                onChange={(event) => {
                  setKeyword(event.target.value);
                  setPage(1);
                }}
                placeholder="Tìm tiêu đề, slug hoặc tóm tắt..."
                className="w-full rounded-lg border py-2 pl-9 pr-3 text-sm"
                style={{
                  background: 'var(--surface)',
                  color: 'var(--text)',
                  borderColor: 'var(--border)',
                }}
              />
            </div>
            <div
              className="flex flex-wrap gap-1.5"
              role="tablist"
              aria-label="Lọc theo kết quả kiểm duyệt"
            >
              {REVIEW_TABS.map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.value}
                  onClick={() => setTab(tab.value)}
                  className="rounded-lg px-3 py-2 text-xs font-medium"
                  style={
                    activeTab === tab.value
                      ? { background: 'var(--primary)', color: 'var(--primary-foreground)' }
                      : { color: 'var(--text-muted)' }
                  }
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div
            className="overflow-hidden rounded-xl border"
            style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1150px] text-sm">
                <thead>
                  <tr
                    className="border-b"
                    style={{ background: 'var(--surface-secondary)', borderColor: 'var(--border)' }}
                  >
                    {[
                      'Tiêu đề',
                      'Danh mục',
                      'Tác giả',
                      'Kết quả kiểm duyệt',
                      'Trạng thái bài viết',
                      'Người kiểm duyệt / Thời gian',
                      'Ghi chú / Lý do',
                      'Thao tác',
                    ].map((heading) => (
                      <th
                        key={heading}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="px-5 py-12 text-center"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Đang tải...
                      </td>
                    </tr>
                  ) : posts.length ? (
                    posts.map((post) => {
                      const latest = post.latestReview;
                      const lifecycle = POST_STATUS_CONFIG[post.status];
                      return (
                        <tr
                          key={post.id}
                          className="border-t"
                          style={{ borderColor: 'var(--border)' }}
                        >
                          <td className="max-w-64 px-4 py-3.5">
                            <div
                              className="truncate font-medium"
                              title={post.title}
                              style={{ color: 'var(--text)' }}
                            >
                              {post.title}
                            </div>
                            <div
                              className="mt-1 truncate text-xs"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              {post.slug}
                            </div>
                          </td>
                          <td
                            className="px-4 py-3.5 text-xs"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {post.category?.name || '—'}
                          </td>
                          <td
                            className="px-4 py-3.5 text-xs"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {post.author?.name || '—'}
                          </td>
                          <td className="px-4 py-3.5">
                            {latest ? (
                              <span
                                className="rounded-full px-2 py-1 text-[11px] font-semibold"
                                style={{
                                  background:
                                    latest.action === 'APPROVED'
                                      ? 'var(--success-light)'
                                      : latest.action === 'REJECTED'
                                        ? 'var(--error-light)'
                                        : 'var(--warning-light)',
                                  color:
                                    latest.action === 'APPROVED'
                                      ? 'var(--success)'
                                      : latest.action === 'REJECTED'
                                        ? 'var(--error)'
                                        : 'var(--warning)',
                                }}
                              >
                                {REVIEW_ACTION_LABEL[latest.action]}
                              </span>
                            ) : (
                              <span style={{ color: 'var(--text-muted)' }}>Chưa có</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`rounded-full px-2 py-1 text-[11px] font-semibold ${lifecycle.className}`}
                            >
                              {lifecycle.label}
                            </span>
                          </td>
                          <td
                            className="px-4 py-3.5 text-xs"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            <span>
                              {latest?.action === 'PENDING'
                                ? `Người gửi: ${reviewerName(latest)}`
                                : reviewerName(latest)}
                            </span>
                            <span
                              className="mt-1 block text-[11px]"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              {latest?.createdAt ? formatPostDateTime(latest.createdAt) : '—'}
                            </span>
                          </td>
                          <td
                            className="max-w-56 truncate px-4 py-3.5 text-xs"
                            title={latest?.comment || ''}
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {latest?.comment || '—'}
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => void openPreview(post)}
                                title="Xem trước và lịch sử"
                                className="rounded-lg p-1.5"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                <Eye size={15} />
                              </button>
                              {permissions.reviewCreate && activeTab === 'PENDING' && (
                                <>
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => void approve(post, false)}
                                    title="Duyệt"
                                    className="rounded-lg p-1.5 disabled:opacity-50"
                                    style={{ color: 'var(--success)' }}
                                  >
                                    <CheckCircle size={15} />
                                  </button>
                                  {permissions.update && (
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => setPublishConfirmation(post)}
                                      title="Duyệt và xuất bản ngay"
                                      className="rounded-lg p-1.5 disabled:opacity-50"
                                      style={{ color: 'var(--primary)' }}
                                    >
                                      <Globe size={15} />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => startReject(post)}
                                    title="Từ chối"
                                    className="rounded-lg p-1.5 disabled:opacity-50"
                                    style={{ color: 'var(--error)' }}
                                  >
                                    <XCircle size={15} />
                                  </button>
                                </>
                              )}
                              {permissions.reviewCreate &&
                                activeTab === 'APPROVED' &&
                                post.status === 'APPROVED' && (
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => startReject(post)}
                                    title="Từ chối lại bài đã duyệt"
                                    className="rounded-lg p-1.5 disabled:opacity-50"
                                    style={{ color: 'var(--error)' }}
                                  >
                                    <XCircle size={15} />
                                  </button>
                                )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td
                        colSpan={8}
                        className="px-5 py-12 text-center"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Không có bài viết phù hợp.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {!loading && total > 0 && (
              <div
                className="flex items-center justify-between border-t px-5 py-4 text-xs"
                style={{
                  background: 'var(--surface-secondary)',
                  borderColor: 'var(--border)',
                  color: 'var(--text-muted)',
                }}
              >
                <span>
                  Hiển thị {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} / {total}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((value) => value - 1)}
                    className="rounded border px-3 py-1.5 disabled:opacity-50"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    Trước
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((value) => value + 1)}
                    className="rounded border px-3 py-1.5 disabled:opacity-50"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    Sau
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      ) : !permissionsLoading && !permissionsError ? (
        <div
          role="alert"
          className="rounded-xl border p-6 text-sm"
          style={{ borderColor: 'var(--border)' }}
        >
          Bạn không có quyền xem danh sách kiểm duyệt.
        </div>
      ) : null}

      <Modal
        open={openModal === 'preview'}
        onClose={() => {
          setOpenModal(null);
          setSelectedPost(null);
        }}
        title="Chi tiết bài viết và lịch sử kiểm duyệt"
        size="xl"
      >
        {detailLoading ? (
          <p className="py-10 text-center">Đang tải chi tiết...</p>
        ) : (
          selectedPost && (
            <div className="space-y-6">
              <section>
                <h3 className="text-xl font-bold">{selectedPost.title}</h3>
                {'summary' in selectedPost && selectedPost.summary && (
                  <p className="mt-2 text-sm text-text-secondary">{selectedPost.summary}</p>
                )}
                {'mediaList' in selectedPost && selectedPost.mediaList?.[0]?.filePath && (
                  <img
                    src={selectedPost.mediaList[0].filePath}
                    alt=""
                    className="mt-4 max-h-72 w-full rounded-xl object-cover"
                  />
                )}
                <p className="mt-3 text-xs text-text-muted">
                  {selectedPost.category?.name || '—'} · {selectedPost.author?.name || '—'}
                </p>
                {'tags' in selectedPost && selectedPost.tags && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {selectedPost.tags.map((tag) => (
                      <span
                        key={tag.id}
                        className="rounded-full bg-surface-secondary px-2.5 py-1 text-xs"
                      >
                        {tag.name}
                      </span>
                    ))}
                  </div>
                )}
                {'content' in selectedPost && (
                  <article
                    className="prose mt-5 max-w-none border-t border-border pt-5"
                    dangerouslySetInnerHTML={{
                      __html: sanitizeHtmlContent(selectedPost.content || ''),
                    }}
                  />
                )}
              </section>
              {permissions.reviewView && (
                <section>
                  <h3 className="mb-4 font-semibold">Lịch sử kiểm duyệt</h3>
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
                            <span
                              className="rounded-full px-2 py-1 text-[11px] font-semibold"
                              style={{
                                background:
                                  review.action === 'APPROVED'
                                    ? 'var(--success-light)'
                                    : review.action === 'REJECTED'
                                      ? 'var(--error-light)'
                                      : 'var(--warning-light)',
                                color:
                                  review.action === 'APPROVED'
                                    ? 'var(--success)'
                                    : review.action === 'REJECTED'
                                      ? 'var(--error)'
                                      : 'var(--warning)',
                              }}
                            >
                              {REVIEW_ACTION_LABEL[review.action]}
                            </span>
                            <span className="text-sm font-medium">
                              {review.reviewerName || review.reviewer?.fullName || '—'}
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
              {permissions.reviewCreate && (activeTab === 'PENDING' || canRejectSelected) && (
                <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
                  {activeTab === 'PENDING' && (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          await approve(selectedPost as ResPostListDTO, false);
                          setOpenModal(null);
                          setSelectedPost(null);
                        }}
                        className="rounded-lg px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                        style={{ background: 'var(--success)' }}
                      >
                        Duyệt bài viết
                      </button>
                      {permissions.update && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            setOpenModal(null);
                            setPublishConfirmation(selectedPost as ResPostListDTO);
                          }}
                          className="rounded-lg px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                          style={{ background: 'var(--primary)' }}
                        >
                          Duyệt & xuất bản ngay
                        </button>
                      )}
                    </>
                  )}
                  {canRejectSelected && (
                    <button
                      type="button"
                      onClick={() => startReject(selectedPost)}
                      className="rounded-lg border px-4 py-2 text-sm font-medium"
                      style={{ borderColor: 'var(--error)', color: 'var(--error)' }}
                    >
                      Từ chối bài viết
                    </button>
                  )}
                </div>
              )}
            </div>
          )
        )}
      </Modal>

      <Modal
        open={openModal === 'reject'}
        onClose={() => {
          if (!busy) {
            setOpenModal(null);
            setSelectedPost(null);
          }
        }}
        title="Từ chối bài viết"
        description={selectedPost ? `Bài viết: ${selectedPost.title}` : undefined}
        footer={
          <>
            <button
              type="button"
              onClick={() => setOpenModal(null)}
              disabled={busy}
              className="rounded-lg border px-4 py-2 text-sm"
              style={{ borderColor: 'var(--border)' }}
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={() => void reject()}
              disabled={busy || !rejectComment.trim()}
              className="rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-50"
              style={{ background: 'var(--error)', color: 'white' }}
            >
              Từ chối
            </button>
          </>
        }
      >
        {activeTab === 'APPROVED' && selectedPost?.status === 'APPROVED' && (
          <p
            className="mb-3 rounded-lg p-3 text-sm"
            style={{ background: 'var(--warning-light)', color: 'var(--warning)' }}
          >
            Lượt từ chối này sẽ được ghi mới vào lịch sử kiểm duyệt và đưa bài viết về trạng thái
            REJECTED.
          </p>
        )}
        <label htmlFor="reject-comment" className="mb-2 block text-sm font-medium">
          Lý do từ chối <span className="text-error">*</span>
        </label>
        <textarea
          id="reject-comment"
          value={rejectComment}
          onChange={(event) => {
            setRejectComment(event.target.value);
            if (event.target.value.trim()) setRejectError('');
          }}
          rows={5}
          required
          aria-invalid={Boolean(rejectError)}
          className="w-full rounded-lg border p-3 text-sm"
          style={{
            background: 'var(--surface)',
            color: 'var(--text)',
            borderColor: rejectError ? 'var(--error)' : 'var(--border)',
          }}
        />
        {rejectError && (
          <p role="alert" className="mt-1 text-sm text-error">
            {rejectError}
          </p>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(publishConfirmation)}
        onClose={() => setPublishConfirmation(null)}
        onConfirm={async () => {
          if (publishConfirmation) await approve(publishConfirmation, true);
        }}
        loading={busy}
        title="Duyệt và xuất bản ngay?"
        confirmText="Duyệt & xuất bản"
      >
        <p>
          Bài viết <strong>{publishConfirmation?.title}</strong> sẽ được đăng công khai ngay sau khi
          xác nhận.
        </p>
      </ConfirmDialog>
    </div>
  );
}
