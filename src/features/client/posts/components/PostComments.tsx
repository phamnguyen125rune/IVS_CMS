'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, ChevronUp, Edit2, LogIn, MessageSquare, Send, Trash2 } from 'lucide-react';

import { commentService } from '@/services/comment.service';
import type { ResCommentDTO } from '@/types/comment.type';
import { formatPostDateTime } from '@/features/posts/shared/utils/post-view';

interface PostCommentsProps {
  postId: number;
  allowComments?: boolean;
}

const PAGE_SIZE = 5;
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
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [commentText, setCommentText] = useState('');
  const [replyTo, setReplyTo] = useState<ResCommentDTO | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingText, setEditingText] = useState('');
  const [actionBusyId, setActionBusyId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const formRef = useRef<HTMLFormElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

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
    fetch('/api/auth/profile', { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) {
          setIsAuthenticated(false);
          setCurrentUserId(null);
          return;
        }
        const profile = (await res.json().catch(() => null)) as {
          id?: number;
          userId?: number;
        } | null;
        setIsAuthenticated(true);
        setCurrentUserId(profile?.userId ?? profile?.id ?? null);
      })
      .catch(() => {
        setIsAuthenticated(false);
        setCurrentUserId(null);
      });
  }, [loadComments]);

  const appendPendingComment = (
    list: ResCommentDTO[],
    created: ResCommentDTO,
    parentId?: number
  ): ResCommentDTO[] => {
    if (!parentId) {
      return [created, ...list];
    }
    return list.map((item) => {
      if (item.commentId === parentId) {
        return { ...item, replies: [...(item.replies ?? []), created] };
      }
      if (item.replies?.length) {
        return { ...item, replies: appendPendingComment(item.replies, created, parentId) };
      }
      return item;
    });
  };

  const updateCommentInTree = (
    list: ResCommentDTO[],
    commentId: number,
    updatedText: string,
    updatedStatus?: ResCommentDTO['status']
  ): ResCommentDTO[] =>
    list.map((item) => {
      if (item.commentId === commentId) {
        return {
          ...item,
          commentText: updatedText,
          ...(updatedStatus ? { status: updatedStatus } : {}),
        };
      }
      if (item.replies?.length) {
        return {
          ...item,
          replies: updateCommentInTree(item.replies, commentId, updatedText, updatedStatus),
        };
      }
      return item;
    });

  const removeCommentInTree = (list: ResCommentDTO[], commentId: number): ResCommentDTO[] =>
    list
      .filter((item) => item.commentId !== commentId)
      .map((item) =>
        item.replies?.length
          ? { ...item, replies: removeCommentInTree(item.replies, commentId) }
          : item
      );

  const handleReplyClick = (item: ResCommentDTO) => {
    setReplyTo(item);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => {
      textareaRef.current?.focus();
    }, 150);
  };

  const handleSaveEdit = async (commentId: number) => {
    const text = editingText.trim();
    if (!text || actionBusyId === commentId) return;
    setActionBusyId(commentId);
    setError('');
    setNotice('');
    try {
      const updated = await commentService.updateComment(commentId, { commentText: text });
      setComments((prev) =>
        updateCommentInTree(prev, commentId, updated.commentText ?? text, updated.status)
      );
      setEditingId(null);
      setEditingText('');
      if (updated.status && updated.status !== 'approved') {
        setNotice('Bình luận đã được cập nhật và đang chờ duyệt lại.');
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể cập nhật bình luận.');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    if (actionBusyId === commentId) return;
    setActionBusyId(commentId);
    setError('');
    try {
      await commentService.deleteComment(commentId);
      setComments((prev) => removeCommentInTree(prev, commentId));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể xóa bình luận.');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const text = commentText.trim();
    if (!text || submitting) return;

    const parentId = replyTo?.commentId;
    setSubmitting(true);
    setError('');
    setNotice('');
    try {
      const created = await commentService.createComment({
        postId,
        parentId,
        commentText: text,
      });
      setCommentText('');
      setReplyTo(null);
      if (created.status === 'approved') {
        await loadComments(0, false);
      } else {
        setComments((prev) => appendPendingComment(prev, created, parentId));
        if (parentId) {
          setExpandedReplies((prev) => ({ ...prev, [parentId]: true }));
        }
        setNotice('Bình luận của bạn đã được gửi và đang chờ duyệt.');
      }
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
              </div>
              <time className="text-xs text-text-muted">{formatPostDateTime(item.createdAt)}</time>
            </div>

            {editingId === item.commentId ? (
              <div className="mt-2 space-y-2">
                <textarea
                  value={editingText}
                  onChange={(e) => setEditingText(e.target.value)}
                  rows={2}
                  className="w-full rounded-lg border border-border bg-surface p-2 text-sm text-text outline-none focus:border-blue-500"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={actionBusyId === item.commentId || !editingText.trim()}
                    onClick={() => void handleSaveEdit(item.commentId)}
                    className="rounded-lg bg-blue-600 px-3 py-1 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {actionBusyId === item.commentId ? 'Đang lưu...' : 'Lưu'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setEditingText('');
                    }}
                    className="rounded-lg border border-border px-3 py-1 text-xs font-medium text-text-muted hover:text-text"
                  >
                    Hủy
                  </button>
                </div>
              </div>
            ) : (
              <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-text-secondary">
                {item.commentText}
              </p>
            )}

            <div className="mt-2 flex flex-wrap items-center gap-4">
              {isAuthenticated && allowComments && (
                <button
                  type="button"
                  onClick={() => handleReplyClick(item)}
                  className="text-xs font-medium text-blue-600 hover:underline"
                >
                  Trả lời
                </button>
              )}
              {currentUserId !== null && item.author?.userId === currentUserId && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(item.commentId);
                      setEditingText(item.commentText);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-text-muted hover:text-text"
                  >
                    <Edit2 size={12} />
                    Sửa
                  </button>
                  <button
                    type="button"
                    disabled={actionBusyId === item.commentId}
                    onClick={() => void handleDeleteComment(item.commentId)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline disabled:opacity-50"
                  >
                    <Trash2 size={12} />
                    Xóa
                  </button>
                </>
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
          ref={formRef}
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
            ref={textareaRef}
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
