'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, ChevronUp, LogIn, MessageSquare, Send } from 'lucide-react';

import { commentService } from '@/services/comment.service';
import type { ResCommentDTO } from '@/types/comment.type';
import { formatPostDateTime } from '@/features/posts/shared/utils/post-view';

interface PostCommentsProps {
  postId: number;
  allowComments?: boolean;
}

const PAGE_SIZE = 10;
const MAX_VISUAL_DEPTH = 3;

export default function PostComments({ postId, allowComments = true }: PostCommentsProps) {
  const pathname = usePathname();
  const [comments, setComments] = useState<ResCommentDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [expandedReplies, setExpandedReplies] = useState<Record<number, boolean>>({});
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [replyTo, setReplyTo] = useState<ResCommentDTO | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadComments = useCallback(
    async (targetPage = 0, append = false) => {
      if (append) {
        setLoadingMore(true);
      }
      try {
        const data = await commentService.getPostComments(
          postId,
          'approved',
          targetPage,
          PAGE_SIZE
        );
        const list = Array.isArray(data) ? data : [];
        setComments((prev) => (append ? [...prev, ...list] : list));
        setPage(targetPage);
        setHasMore(list.length === PAGE_SIZE);
      } catch {
        if (!append) setComments([]);
        setHasMore(false);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [postId]
  );

  useEffect(() => {
    void loadComments(0, false);
    fetch('/api/v1/permissions/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiLink: 'post', actionName: 'VIEW' }),
      cache: 'no-store',
    })
      .then((res) => setIsAuthenticated(res.ok))
      .catch(() => setIsAuthenticated(false));
  }, [loadComments]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const text = commentText.trim();
    if (!text || submitting) return;

    setSubmitting(true);
    setError('');
    setNotice('');
    try {
      await commentService.createComment({
        postId,
        parentId: replyTo?.commentId,
        commentText: text,
      });
      setCommentText('');
      setReplyTo(null);
      setNotice('Bình luận của bạn đã được gửi và đang chờ duyệt.');
      await loadComments();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể gửi bình luận.');
    } finally {
      setSubmitting(false);
    }
  };

  const locale = pathname?.split('/')[1] || 'vi';
  const loginHref = `/${locale}/dang-nhap?callbackUrl=${encodeURIComponent(pathname || `/${locale}/bai-viet`)}`;

  const toggleReplies = (commentId: number) => {
    setExpandedReplies((prev) => ({ ...prev, [commentId]: !prev[commentId] }));
  };

  const renderComment = (item: ResCommentDTO, depth = 0) => {
    const replies = item.replies ?? [];
    const isExpanded = Boolean(expandedReplies[item.commentId]);
    const initial = (item.author?.fullName || 'U').trim().charAt(0).toUpperCase();

    return (
      <div
        key={item.commentId}
        className={
          depth === 0
            ? 'py-4'
            : depth <= MAX_VISUAL_DEPTH
              ? 'ml-6 mt-3 border-l-2 border-border pl-4'
              : 'mt-3'
        }
      >
        <div className="flex items-start gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-500/10 text-xs font-bold text-blue-600">
            {initial}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-text">
                  {item.author?.fullName || 'Người dùng'}
                </span>
                {item.status === 'pending' && (
                  <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-600">
                    Đang chờ duyệt
                  </span>
                )}
              </div>
              <time className="text-xs text-text-muted">{formatPostDateTime(item.createdAt)}</time>
            </div>

            <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-text-secondary">
              {item.commentText}
            </p>

            <div className="mt-2 flex flex-wrap items-center gap-4">
              {isAuthenticated && allowComments && (
                <button
                  type="button"
                  onClick={() => setReplyTo(item)}
                  className="text-xs font-medium text-blue-600 hover:underline"
                >
                  Trả lời
                </button>
              )}
              {replies.length > 0 && (
                <button
                  type="button"
                  onClick={() => toggleReplies(item.commentId)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-text-muted hover:text-text"
                >
                  {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  {isExpanded ? 'Ẩn câu trả lời' : `Xem ${replies.length} câu trả lời`}
                </button>
              )}
            </div>
          </div>
        </div>

        {isExpanded && replies.length > 0 && (
          <div className="mt-2 space-y-2">
            {replies.map((reply) => renderComment(reply, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <section className="mt-10 border-t border-border pt-8" aria-labelledby="post-comments-title">
      <div className="mb-5 flex items-center gap-2">
        <MessageSquare size={18} className="text-blue-600" />
        <h2 id="post-comments-title" className="font-display text-xl font-bold text-text">
          Bình luận
        </h2>
      </div>

      {!allowComments ? (
        <p className="rounded-xl border border-border bg-surface-secondary p-4 text-sm text-text-muted">
          Bài viết đã tắt bình luận.
        </p>
      ) : !isAuthenticated ? (
        <div className="rounded-xl border border-border bg-surface-secondary p-5 text-center">
          <p className="mb-3 text-sm text-text-secondary">
            Vui lòng đăng nhập để tham gia bình luận.
          </p>
          <Link
            href={loginHref}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
          >
            <LogIn size={16} />
            Đăng nhập để bình luận
          </Link>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="mb-6 space-y-3 rounded-xl border border-border bg-surface-secondary p-4"
        >
          {replyTo && (
            <div className="flex items-center justify-between rounded-lg bg-blue-500/10 px-3 py-1.5 text-xs text-blue-600">
              <span>
                Đang trả lời: <strong>{replyTo.author?.fullName}</strong>
              </span>
              <button type="button" onClick={() => setReplyTo(null)} className="underline">
                Hủy
              </button>
            </div>
          )}
          <textarea
            value={commentText}
            onChange={(event) => setCommentText(event.target.value)}
            rows={3}
            placeholder="Viết bình luận của bạn..."
            className="w-full rounded-xl border border-border bg-surface p-3 text-sm text-text outline-none focus:border-blue-500"
            required
          />
          {error && <p className="text-xs text-red-600">{error}</p>}
          {notice && <p className="text-xs font-medium text-emerald-600">{notice}</p>}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting || !commentText.trim()}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
            >
              <Send size={14} />
              {submitting ? 'Đang gửi...' : 'Gửi bình luận'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="mt-4 text-sm text-text-muted">Đang tải bình luận...</p>
      ) : comments.length > 0 ? (
        <>
          <div className="divide-y divide-border">
            {comments.map((item) => renderComment(item))}
          </div>
          {(hasMore || comments.length > PAGE_SIZE) && (
            <div className="mt-4 flex items-center gap-4">
              {hasMore && (
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={() => void loadComments(page + 1, true)}
                  className="text-sm font-medium text-blue-600 hover:underline disabled:opacity-50"
                >
                  {loadingMore ? 'Đang tải...' : 'Xem thêm bình luận'}
                </button>
              )}
              {comments.length > PAGE_SIZE && (
                <button
                  type="button"
                  onClick={() => void loadComments(0, false)}
                  className="text-sm font-medium text-text-muted hover:text-text hover:underline"
                >
                  Thu gọn
                </button>
              )}
            </div>
          )}
        </>
      ) : (
        <p className="mt-4 text-sm text-text-muted">Chưa có bình luận nào.</p>
      )}
    </section>
  );
}
