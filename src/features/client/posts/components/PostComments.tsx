'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, ChevronUp, Edit2, LogIn, MessageSquare, Send, Trash2 } from 'lucide-react';

import type { ResCommentDTO } from '@/types/comment.type';
import { formatPostDateTime } from '@/features/posts/shared/utils/post-view';

import { COMMENTS_PAGE_SIZE, usePostComments } from '../hooks/usePostComments';

interface PostCommentsProps {
  postId: number;
  allowComments?: boolean;
}

const MAX_VISUAL_DEPTH = 3;

export default function PostComments({ postId, allowComments = true }: PostCommentsProps) {
  const pathname = usePathname();
  const formRef = useRef<HTMLFormElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const focusTimerRef = useRef<number | null>(null);

  const {
    comments,
    loading,
    loadingMore,
    page,
    hasMore,
    expandedReplies,
    isAuthenticated,
    currentUserId,
    commentText,
    replyTo,
    editingId,
    editingText,
    actionBusyId,
    submitting,
    notice,
    error,
    setCommentText,
    setReplyTo,
    setEditingText,
    loadComments,
    handleSaveEdit,
    handleDeleteComment,
    handleSubmit,
    toggleReplies,
    startEdit,
    cancelEdit,
  } = usePostComments(postId);

  useEffect(() => {
    return () => {
      if (focusTimerRef.current !== null) {
        window.clearTimeout(focusTimerRef.current);
      }
    };
  }, []);

  const handleReplyClick = (item: ResCommentDTO) => {
    setReplyTo(item);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (focusTimerRef.current !== null) {
      window.clearTimeout(focusTimerRef.current);
    }
    focusTimerRef.current = window.setTimeout(() => {
      textareaRef.current?.focus();
    }, 150);
  };

  const locale = pathname?.split('/')[1] || 'vi';
  const loginHref = `/${locale}/dang-nhap?callbackUrl=${encodeURIComponent(pathname || `/${locale}/bai-viet`)}`;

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
                  aria-label="Nội dung chỉnh sửa bình luận"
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
                    onClick={cancelEdit}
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
                    onClick={() => startEdit(item)}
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
          {error && (
            <p role="alert" className="text-xs text-red-600">
              {error}
            </p>
          )}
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
          {(hasMore || comments.length > COMMENTS_PAGE_SIZE) && (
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
              {comments.length > COMMENTS_PAGE_SIZE && (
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
