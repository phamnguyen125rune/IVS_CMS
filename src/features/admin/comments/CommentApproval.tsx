'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle,
  ExternalLink,
  FileText,
  MessageSquare,
  Reply,
  Search,
  Send,
  ShieldAlert,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';

import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Modal from '@/components/ui/Modal';
import SpamKeywordsModal from './components/SpamKeywordsModal';
import { commentService } from '@/services/comment.service';
import { postService } from '@/services/post.service';
import type { ResCommentDTO } from '@/types/comment.type';
import type { ResPostListDTO } from '@/types/post.type';
import { formatPostDateTime } from '@/features/posts/shared/utils/post-view';

type CommentTab = 'pending' | 'approved' | 'rejected' | 'spam' | 'ALL';

const TABS: Array<{ value: CommentTab; label: string }> = [
  { value: 'pending', label: 'Chờ duyệt' },
  { value: 'approved', label: 'Đã duyệt' },
  { value: 'rejected', label: 'Từ chối' },
  { value: 'spam', label: 'Spam' },
  { value: 'ALL', label: 'Tất cả' },
];

const STATUS_STYLE: Record<ResCommentDTO['status'], { label: string; style: React.CSSProperties }> =
  {
    pending: {
      label: 'Chờ duyệt',
      style: { background: 'var(--warning-light)', color: 'var(--warning)' },
    },
    approved: {
      label: 'Đã duyệt',
      style: { background: 'var(--success-light)', color: 'var(--success)' },
    },
    rejected: {
      label: 'Từ chối',
      style: { background: 'var(--error-light)', color: 'var(--error)' },
    },
    spam: {
      label: 'Spam',
      style: { background: 'var(--surface-tertiary)', color: 'var(--text-muted)' },
    },
  };

interface PostSummary {
  postId: number;
  title: string;
  slug?: string;
  summary?: string;
  featuredMedia?: string;
  comments: ResCommentDTO[];
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  spamCount: number;
}

export default function CommentApproval() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryPostId = searchParams.get('postId') ? Number(searchParams.get('postId')) : null;

  const [allComments, setAllComments] = useState<ResCommentDTO[]>([]);
  const [postsMap, setPostsMap] = useState<Record<number, ResPostListDTO>>({});
  const [selectedPostId, setSelectedPostId] = useState<number | null>(queryPostId);
  const [activeTab, setActiveTab] = useState<CommentTab>('pending');
  const [keyword, setKeyword] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({});
  const [replyTarget, setReplyTarget] = useState<ResCommentDTO | null>(null);
  const [replyText, setReplyText] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [confirmAction, setConfirmAction] = useState<
    { type: 'delete'; ids: number[] } | { type: 'approveAll'; ids: number[] } | null
  >(null);
  const [rejectTarget, setRejectTarget] = useState<number[] | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const [spamModalOpen, setSpamModalOpen] = useState(false);
  const [commentPage, setCommentPage] = useState(0);
  const [postFilter, setPostFilter] = useState<'all' | 'has_comments' | 'closed'>('all');
  const [postSearch, setPostSearch] = useState('');
  const [postPage, setPostPage] = useState(0);
  const ADMIN_COMMENT_PAGE_SIZE = 10;
  const ADMIN_POST_PAGE_SIZE = 10;

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 3000);
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [commentsData, postsData] = await Promise.all([
        commentService.getAllComments('ALL'),
        postService.getPosts({}, 1, 100),
      ]);
      const list = Array.isArray(commentsData) ? commentsData : [];
      setAllComments(list);
      const map: Record<number, ResPostListDTO> = {};
      for (const p of postsData.result || []) {
        map[p.id] = p;
      }
      setPostsMap(map);
    } catch (reason) {
      showToast(
        reason instanceof Error ? reason.message : 'Không thể tải dữ liệu bình luận.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const tabCounts = useMemo(() => {
    const counts: Record<CommentTab, number> = {
      pending: 0,
      approved: 0,
      rejected: 0,
      spam: 0,
      ALL: allComments.length,
    };
    for (const c of allComments) {
      if (c.status in counts) counts[c.status] += 1;
    }
    return counts;
  }, [allComments]);

  const filteredComments = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return allComments.filter((c) => {
      if (activeTab !== 'ALL' && c.status !== activeTab) return false;
      if (fromDate && c.createdAt && c.createdAt.slice(0, 10) < fromDate) return false;
      if (toDate && c.createdAt && c.createdAt.slice(0, 10) > toDate) return false;
      if (kw) {
        const postTitle = postsMap[c.postId]?.title?.toLowerCase() || '';
        const authorName = c.author?.fullName?.toLowerCase() || '';
        const text = c.commentText?.toLowerCase() || '';
        if (!text.includes(kw) && !authorName.includes(kw) && !postTitle.includes(kw)) {
          return false;
        }
      }
      return true;
    });
  }, [allComments, activeTab, fromDate, toDate, keyword, postsMap]);

  const postSummaries = useMemo<PostSummary[]>(() => {
    const grouped = new Map<number, ResCommentDTO[]>();
    for (const postIdStr of Object.keys(postsMap)) {
      const pid = Number(postIdStr);
      if (queryPostId && pid !== queryPostId) continue;
      grouped.set(pid, []);
    }
    for (const c of allComments) {
      if (queryPostId && c.postId !== queryPostId) continue;
      const arr = grouped.get(c.postId) || [];
      arr.push(c);
      grouped.set(c.postId, arr);
    }

    const result: PostSummary[] = [];
    for (const [postId, comments] of grouped.entries()) {
      const post = postsMap[postId];
      const kw = keyword.trim().toLowerCase();
      if (kw) {
        const matchesPost = post?.title?.toLowerCase().includes(kw);
        const matchesComment = comments.some(
          (c) =>
            c.commentText?.toLowerCase().includes(kw) ||
            c.author?.fullName?.toLowerCase().includes(kw)
        );
        if (!matchesPost && !matchesComment) continue;
      }

      result.push({
        postId,
        title: post?.title || `Bài viết #${postId}`,
        slug: post?.slug,
        summary: post?.summary,
        featuredMedia: post?.featuredMedia,
        comments,
        pendingCount: comments.filter((c) => c.status === 'pending').length,
        approvedCount: comments.filter((c) => c.status === 'approved').length,
        rejectedCount: comments.filter((c) => c.status === 'rejected').length,
        spamCount: comments.filter((c) => c.status === 'spam').length,
      });
    }

    return result.sort(
      (a, b) => b.pendingCount - a.pendingCount || b.comments.length - a.comments.length
    );
  }, [allComments, postsMap, queryPostId, keyword]);

  useEffect(() => {
    if (queryPostId) {
      setSelectedPostId(queryPostId);
    } else if (
      postSummaries.length > 0 &&
      !postSummaries.some((p) => p.postId === selectedPostId)
    ) {
      setSelectedPostId(postSummaries[0].postId);
    } else if (postSummaries.length === 0) {
      setSelectedPostId(null);
    }
  }, [postSummaries, queryPostId, selectedPostId]);

  const filteredPostSummaries = useMemo(() => {
    const q = postSearch.trim().toLowerCase();
    return postSummaries.filter((item) => {
      if (q && !item.title.toLowerCase().includes(q)) return false;
      if (postFilter === 'has_comments') return item.comments.length > 0;
      if (postFilter === 'closed') return postsMap[item.postId]?.allowComments === false;
      return true;
    });
  }, [postSummaries, postFilter, postSearch, postsMap]);

  const totalPostPages = Math.max(
    1,
    Math.ceil(filteredPostSummaries.length / ADMIN_POST_PAGE_SIZE)
  );
  const paginatedPostSummaries = useMemo(
    () =>
      filteredPostSummaries.slice(
        postPage * ADMIN_POST_PAGE_SIZE,
        (postPage + 1) * ADMIN_POST_PAGE_SIZE
      ),
    [filteredPostSummaries, postPage]
  );

  const activePost = useMemo(
    () => postSummaries.find((p) => p.postId === selectedPostId) || null,
    [postSummaries, selectedPostId]
  );

  const visiblePostComments = useMemo(() => {
    if (!selectedPostId) return [];
    return filteredComments.filter((c) => c.postId === selectedPostId);
  }, [filteredComments, selectedPostId]);

  const commentById = useMemo(() => {
    const map = new Map<number, ResCommentDTO>();
    for (const c of allComments) map.set(c.commentId, c);
    return map;
  }, [allComments]);

  const commentTree = useMemo(() => {
    const visibleIds = new Set(visiblePostComments.map((c) => c.commentId));
    const childrenMap = new Map<number, ResCommentDTO[]>();
    const roots: ResCommentDTO[] = [];

    for (const c of visiblePostComments) {
      if (c.parentId && visibleIds.has(c.parentId)) {
        const arr = childrenMap.get(c.parentId) || [];
        arr.push(c);
        childrenMap.set(c.parentId, arr);
      } else {
        roots.push(c);
      }
    }
    return { roots, childrenMap };
  }, [visiblePostComments]);

  const handleStatusChange = async (ids: number[], status: ResCommentDTO['status']) => {
    if (ids.length === 0) return;
    setBusy(true);
    try {
      await Promise.all(ids.map((id) => commentService.changeStatus(id, status)));
      setSelectedIds([]);
      showToast(
        `Đã cập nhật ${ids.length} bình luận sang ${STATUS_STYLE[status].label}.`,
        'success'
      );
      await fetchData();
    } catch (reason) {
      showToast(reason instanceof Error ? reason.message : 'Cập nhật thất bại.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (ids: number[]) => {
    if (ids.length === 0) return;
    setBusy(true);
    try {
      await Promise.all(ids.map((id) => commentService.deleteComment(id)));
      setSelectedIds([]);
      setConfirmAction(null);
      showToast(`Đã xóa ${ids.length} bình luận.`, 'success');
      await fetchData();
    } catch (reason) {
      showToast(reason instanceof Error ? reason.message : 'Xóa thất bại.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleReplySubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!replyTarget || !replyText.trim() || busy) return;
    setBusy(true);
    try {
      await commentService.createComment({
        postId: replyTarget.postId,
        parentId: replyTarget.commentId,
        commentText: replyText.trim(),
      });
      setReplyTarget(null);
      setReplyText('');
      showToast('Đã gửi phản hồi (hiển thị ngay).', 'success');
      await fetchData();
    } catch (reason) {
      showToast(reason instanceof Error ? reason.message : 'Không thể gửi phản hồi.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleAllowComments = async () => {
    if (!activePost) return;
    const nextValue =
      (postsMap[activePost.postId] as { allowComments?: boolean } | undefined)?.allowComments ===
      false;
    try {
      const res = await fetch(`/api/v1/posts/${activePost.postId}/allow-comments`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ allowComments: nextValue }),
      });
      if (!res.ok) throw new Error('Không thể cập nhật trạng thái bình luận');
      setPostsMap((prev) => {
        const current = prev[activePost.postId];
        if (!current) return prev;
        return {
          ...prev,
          [activePost.postId]: { ...current, allowComments: nextValue },
        };
      });
      showToast(
        nextValue ? 'Đã bật bình luận cho bài viết' : 'Đã tắt bình luận cho bài viết',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi cập nhật', 'error');
    }
  };

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const nextPendingPost = () => {
    const next = postSummaries.find((p) => p.pendingCount > 0 && p.postId !== selectedPostId);
    if (next) {
      setSelectedPostId(next.postId);
      setSelectedIds([]);
    }
  };

  const renderCommentNode = (item: ResCommentDTO, depth = 0) => {
    const badge = STATUS_STYLE[item.status] || STATUS_STYLE.pending;
    const parent = item.parentId ? commentById.get(item.parentId) : null;
    const parentHidden = parent && (parent.status === 'rejected' || parent.status === 'spam');
    const isLong = (item.commentText?.length || 0) > 200;
    const expanded = Boolean(expandedIds[item.commentId]);
    const displayText =
      isLong && !expanded ? `${item.commentText.slice(0, 200)}...` : item.commentText;
    const children = commentTree.childrenMap.get(item.commentId) || [];

    return (
      <div
        key={item.commentId}
        className={depth > 0 ? 'ml-5 mt-2 border-l-2 pl-3' : 'mt-2'}
        style={depth > 0 ? { borderColor: 'var(--border)' } : undefined}
      >
        <div
          className="rounded-lg border px-3 py-2.5 transition-colors"
          style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <div className="grid grid-cols-1 items-center gap-3 lg:grid-cols-12">
            <div className="flex min-w-0 items-center gap-2 lg:col-span-3">
              <input
                type="checkbox"
                checked={selectedIds.includes(item.commentId)}
                onChange={() => toggleSelect(item.commentId)}
                className="h-3.5 w-3.5 shrink-0 rounded"
                style={{ accentColor: 'var(--primary)' }}
              />
              <div
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                style={{ background: 'var(--primary-light)', color: 'var(--primary)' }}
              >
                {(item.author?.fullName || 'U').charAt(0).toUpperCase()}
              </div>
              <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                <span className="truncate text-xs font-semibold">
                  {item.author?.fullName || 'Người dùng'}
                </span>
                <span
                  className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                  style={badge.style}
                >
                  {badge.label}
                </span>
              </div>
            </div>

            <div className="min-w-0 overflow-hidden lg:col-span-6">
              <p
                className="break-words whitespace-pre-wrap text-xs leading-relaxed"
                style={{ color: 'var(--text-secondary)' }}
              >
                {displayText}
              </p>
              {isLong && (
                <button
                  type="button"
                  onClick={() =>
                    setExpandedIds((prev) => ({ ...prev, [item.commentId]: !expanded }))
                  }
                  className="mt-0.5 text-[11px] font-semibold hover:underline"
                  style={{ color: 'var(--primary)' }}
                >
                  {expanded ? 'Thu gọn' : 'Xem thêm'}
                </button>
              )}
            </div>

            <div className="flex shrink-0 items-center justify-end gap-1 lg:col-span-3">
              {item.status !== 'approved' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleStatusChange([item.commentId], 'approved')}
                  title="Duyệt"
                  className="rounded-lg p-1.5 hover:bg-[var(--hover)] disabled:opacity-50"
                  style={{ color: 'var(--success)' }}
                >
                  <CheckCircle size={15} />
                </button>
              )}
              {item.status !== 'rejected' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setRejectTarget([item.commentId]);
                    setRejectReason('');
                  }}
                  title="Từ chối"
                  className="rounded-lg p-1.5 hover:bg-[var(--hover)] disabled:opacity-50"
                  style={{ color: 'var(--error)' }}
                >
                  <XCircle size={15} />
                </button>
              )}
              {item.status !== 'spam' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleStatusChange([item.commentId], 'spam')}
                  title="Đánh dấu Spam"
                  className="rounded-lg p-1.5 hover:bg-[var(--hover)] disabled:opacity-50"
                  style={{ color: 'var(--warning)' }}
                >
                  <ShieldAlert size={15} />
                </button>
              )}
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setReplyTarget(replyTarget?.commentId === item.commentId ? null : item);
                  setReplyText('');
                }}
                title="Trả lời"
                className="rounded-lg p-1.5 hover:bg-[var(--hover)] disabled:opacity-50"
                style={{ color: 'var(--primary)' }}
              >
                <Reply size={15} />
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmAction({ type: 'delete', ids: [item.commentId] })}
                title="Xóa"
                className="rounded-lg p-1.5 hover:bg-[var(--hover)] disabled:opacity-50"
                style={{ color: 'var(--text-muted)' }}
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>

          {parentHidden && (
            <div
              className="mt-2 flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs"
              style={{ background: 'var(--warning-light)', color: 'var(--warning)' }}
            >
              <AlertTriangle size={13} />
              <span>Bình luận cha đang ở trạng thái {STATUS_STYLE[parent.status].label}.</span>
            </div>
          )}

          <div
            className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]"
            style={{ color: 'var(--text-muted)' }}
          >
            <span>ID #{item.commentId}</span>
            <span>Tạo: {formatPostDateTime(item.createdAt)}</span>
            {item.updatedAt && <span>Cập nhật: {formatPostDateTime(item.updatedAt)}</span>}
          </div>

          {replyTarget?.commentId === item.commentId && (
            <form
              onSubmit={handleReplySubmit}
              className="mt-3 flex gap-2 border-t pt-3"
              style={{ borderColor: 'var(--border)' }}
            >
              <input
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Nhập phản hồi quản trị viên..."
                className="flex-1 rounded-lg border px-3 py-1.5 text-sm outline-none"
                style={{
                  background: 'var(--surface-secondary)',
                  borderColor: 'var(--border)',
                  color: 'var(--text)',
                }}
                required
              />
              <button
                type="submit"
                disabled={busy || !replyText.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                style={{ background: 'var(--primary)' }}
              >
                <Send size={13} /> Gửi
              </button>
            </form>
          )}
        </div>
        {children.map((child) => renderCommentNode(child, depth + 1))}
      </div>
    );
  };

  const pendingInView = visiblePostComments
    .filter((c) => c.status === 'pending')
    .map((c) => c.commentId);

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

      {/* Header & Filter Bar */}
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold">Quản lý bình luận theo bài viết</h1>
          <p className="mt-0.5 text-sm" style={{ color: 'var(--text-muted)' }}>
            {tabCounts.pending} bình luận chờ duyệt · {postSummaries.length} bài viết có bình luận
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSpamModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-surface-secondary"
            style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
          >
            <ShieldAlert size={14} className="text-amber-500" /> Cài đặt lọc spam
          </button>
          {queryPostId && (
            <button
              type="button"
              onClick={() => router.push('/vi/admin/binh-luan')}
              className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium"
              style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
            >
              <X size={14} /> Xóa bộ lọc bài viết (#{queryPostId})
            </button>
          )}
        </div>
      </header>

      <div
        className="mb-5 space-y-3 rounded-xl border p-4"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5" role="tablist">
            {TABS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.value}
                onClick={() => {
                  setActiveTab(tab.value);
                  setSelectedIds([]);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium"
                style={
                  activeTab === tab.value
                    ? { background: 'var(--primary)', color: 'var(--primary-foreground)' }
                    : { color: 'var(--text-muted)' }
                }
              >
                <span>{tab.label}</span>
                <span className="rounded-full bg-black/10 px-1.5 py-0.5 text-[10px]">
                  {tabCounts[tab.value]}
                </span>
              </button>
            ))}
          </div>

          {pendingInView.length > 0 && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmAction({ type: 'approveAll', ids: pendingInView })}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
              style={{ background: 'var(--success)' }}
            >
              <CheckCircle size={14} /> Duyệt tất cả đang hiển thị ({pendingInView.length})
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-56 flex-1">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2"
              style={{ color: 'var(--text-muted)' }}
            />
            <input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm nội dung, tên người dùng, tiêu đề bài viết..."
              className="w-full rounded-lg border py-2 pl-9 pr-3 text-sm outline-none"
              style={{
                background: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
            />
          </div>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="rounded-lg border px-2.5 py-2 text-xs"
            style={{
              background: 'var(--surface)',
              borderColor: 'var(--border)',
              color: 'var(--text-secondary)',
            }}
            aria-label="Từ ngày"
          />
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="rounded-lg border px-2.5 py-2 text-xs"
            style={{
              background: 'var(--surface)',
              borderColor: 'var(--border)',
              color: 'var(--text-secondary)',
            }}
            aria-label="Đến ngày"
          />
        </div>

        {selectedIds.length > 0 && (
          <div
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs"
            style={{ background: 'var(--primary-light)', borderColor: 'var(--primary-soft)' }}
          >
            <span className="font-semibold">Đã chọn {selectedIds.length} bình luận</span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleStatusChange(selectedIds, 'approved')}
                className="rounded-md px-2.5 py-1 font-semibold text-white"
                style={{ background: 'var(--success)' }}
              >
                Duyệt
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setRejectTarget(selectedIds);
                  setRejectReason('');
                }}
                className="rounded-md px-2.5 py-1 font-semibold text-white"
                style={{ background: 'var(--error)' }}
              >
                Từ chối
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleStatusChange(selectedIds, 'spam')}
                className="rounded-md px-2.5 py-1 font-semibold text-white"
                style={{ background: 'var(--warning)' }}
              >
                Spam
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmAction({ type: 'delete', ids: selectedIds })}
                className="rounded-md border px-2.5 py-1 font-semibold"
                style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
              >
                Xóa
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Master-Detail */}
      <div className="flex flex-col gap-5 lg:flex-row">
        {/* Left column: Post list */}
        <aside
          className="w-full shrink-0 rounded-xl border p-3 lg:w-80"
          style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <div className="mb-2.5 flex items-center justify-between px-1">
            <span className="text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
              Bài viết ({filteredPostSummaries.length})
            </span>
            {postSummaries.some((p) => p.pendingCount > 0 && p.postId !== selectedPostId) && (
              <button
                type="button"
                onClick={nextPendingPost}
                className="inline-flex items-center gap-1 text-xs font-semibold hover:underline"
                style={{ color: 'var(--primary)' }}
              >
                Bài chờ tiếp <ArrowRight size={12} />
              </button>
            )}
          </div>

          <div className="mb-2.5 flex flex-col gap-2">
            <input
              type="text"
              value={postSearch}
              onChange={(e) => {
                setPostSearch(e.target.value);
                setPostPage(0);
              }}
              placeholder="Tìm tên bài viết..."
              className="w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none"
              style={{
                background: 'var(--surface-secondary)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
            />
            <select
              value={postFilter}
              onChange={(e) => {
                setPostFilter(e.target.value as 'all' | 'has_comments' | 'closed');
                setPostPage(0);
              }}
              aria-label="Lọc bài viết theo trạng thái"
              className="w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none"
              style={{
                background: 'var(--surface-secondary)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
            >
              <option value="all">Tất cả bài viết</option>
              <option value="has_comments">Có bình luận</option>
              <option value="closed">Đã tắt bình luận</option>
            </select>
          </div>

          <div className="max-h-[60vh] space-y-2 overflow-y-auto pr-1">
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-16 animate-pulse rounded-xl"
                  style={{ background: 'var(--surface-secondary)' }}
                />
              ))
            ) : paginatedPostSummaries.length > 0 ? (
              paginatedPostSummaries.map((item) => {
                const isSelected = item.postId === selectedPostId;
                return (
                  <button
                    key={item.postId}
                    type="button"
                    onClick={() => {
                      setSelectedPostId(item.postId);
                      setSelectedIds([]);
                    }}
                    className="flex w-full items-start gap-2.5 rounded-xl border p-2.5 text-left transition-all"
                    style={{
                      borderColor: isSelected ? 'var(--primary)' : 'var(--border)',
                      background: isSelected ? 'var(--primary-light)' : 'var(--surface)',
                    }}
                  >
                    {item.featuredMedia ? (
                      <img
                        src={item.featuredMedia}
                        alt=""
                        className="h-11 w-11 shrink-0 rounded-lg object-cover"
                      />
                    ) : (
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg"
                        style={{
                          background: 'var(--surface-secondary)',
                          color: 'var(--text-muted)',
                        }}
                      >
                        <MessageSquare size={16} />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="line-clamp-2 text-xs font-semibold">{item.title}</div>
                      <div
                        className="mt-1 flex items-center gap-2 text-[11px]"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {item.pendingCount > 0 && (
                          <span
                            className="rounded-full px-1.5 py-0.5 font-semibold"
                            style={{ background: 'var(--warning-light)', color: 'var(--warning)' }}
                          >
                            {item.pendingCount} chờ
                          </span>
                        )}
                        <span>{item.comments.length} bình luận</span>
                      </div>
                    </div>
                  </button>
                );
              })
            ) : (
              <p className="py-8 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                Không có bài viết nào.
              </p>
            )}
          </div>

          {totalPostPages > 1 && (
            <div
              className="mt-3 flex items-center justify-between border-t pt-2.5 text-xs"
              style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
            >
              <button
                type="button"
                disabled={postPage === 0}
                onClick={() => setPostPage((p) => Math.max(0, p - 1))}
                className="rounded-md border px-2 py-1 font-medium disabled:opacity-40"
                style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
              >
                Trước
              </button>
              <span>
                Trang {postPage + 1}/{totalPostPages}
              </span>
              <button
                type="button"
                disabled={postPage + 1 >= totalPostPages}
                onClick={() => setPostPage((p) => Math.min(totalPostPages - 1, p + 1))}
                className="rounded-md border px-2 py-1 font-medium disabled:opacity-40"
                style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
              >
                Sau
              </button>
            </div>
          )}
        </aside>

        {/* Right column: Comment thread */}
        <section
          className="min-w-0 flex-1 rounded-xl border p-5"
          style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="h-24 animate-pulse rounded-xl"
                  style={{ background: 'var(--surface-secondary)' }}
                />
              ))}
            </div>
          ) : activePost ? (
            <>
              <div
                className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b pb-4"
                style={{ borderColor: 'var(--border)' }}
              >
                <div>
                  <h2 className="text-lg font-bold">{activePost.title}</h2>
                  <div className="mt-1.5 flex flex-wrap gap-2 text-xs">
                    <span className="rounded-full px-2 py-0.5" style={STATUS_STYLE.pending.style}>
                      Chờ: {activePost.pendingCount}
                    </span>
                    <span className="rounded-full px-2 py-0.5" style={STATUS_STYLE.approved.style}>
                      Duyệt: {activePost.approvedCount}
                    </span>
                    <span className="rounded-full px-2 py-0.5" style={STATUS_STYLE.rejected.style}>
                      Từ chối: {activePost.rejectedCount}
                    </span>
                    <span className="rounded-full px-2 py-0.5" style={STATUS_STYLE.spam.style}>
                      Spam: {activePost.spamCount}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleToggleAllowComments()}
                    className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-surface-secondary"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    <MessageSquare size={14} />
                    {(postsMap[activePost.postId] as { allowComments?: boolean } | undefined)
                      ?.allowComments === false
                      ? 'Bật bình luận'
                      : 'Tắt bình luận'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrawerOpen((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    <FileText size={14} /> Tóm tắt bài viết
                  </button>
                  {activePost.slug && (
                    <Link
                      href={`/vi/bai-viet/${activePost.slug}`}
                      target="_blank"
                      className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium"
                      style={{ borderColor: 'var(--border)', color: 'var(--primary)' }}
                    >
                      <ExternalLink size={14} /> Xem bài
                    </Link>
                  )}
                </div>
              </div>

              {drawerOpen && (
                <div
                  className="mb-4 rounded-xl border p-4 text-sm"
                  style={{ background: 'var(--surface-secondary)', borderColor: 'var(--border)' }}
                >
                  <div className="mb-1 flex items-center justify-between text-xs font-semibold">
                    <span>Tóm tắt bài viết</span>
                    <button type="button" onClick={() => setDrawerOpen(false)}>
                      <X size={14} />
                    </button>
                  </div>
                  <p style={{ color: 'var(--text-secondary)' }}>
                    {activePost.summary || 'Bài viết chưa có tóm tắt.'}
                  </p>
                </div>
              )}

              {commentTree.roots.length > 0 ? (
                <>
                  <div>
                    {commentTree.roots
                      .slice(
                        commentPage * ADMIN_COMMENT_PAGE_SIZE,
                        (commentPage + 1) * ADMIN_COMMENT_PAGE_SIZE
                      )
                      .map((root) => renderCommentNode(root))}
                  </div>
                  {commentTree.roots.length > ADMIN_COMMENT_PAGE_SIZE && (
                    <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs">
                      <span style={{ color: 'var(--text-muted)' }}>
                        Trang {commentPage + 1} /{' '}
                        {Math.ceil(commentTree.roots.length / ADMIN_COMMENT_PAGE_SIZE)} (
                        {commentTree.roots.length} bình luận gốc)
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={commentPage === 0}
                          onClick={() => setCommentPage((p) => Math.max(0, p - 1))}
                          className="rounded-lg border px-3 py-1.5 font-medium disabled:opacity-40"
                          style={{ borderColor: 'var(--border)' }}
                        >
                          Trước
                        </button>
                        <button
                          type="button"
                          disabled={
                            (commentPage + 1) * ADMIN_COMMENT_PAGE_SIZE >= commentTree.roots.length
                          }
                          onClick={() => setCommentPage((p) => p + 1)}
                          className="rounded-lg border px-3 py-1.5 font-medium disabled:opacity-40"
                          style={{ borderColor: 'var(--border)' }}
                        >
                          Sau
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="py-12 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                  {activeTab === 'pending' && !keyword && !fromDate && !toDate
                    ? 'Bài viết này đã hết bình luận chờ duyệt.'
                    : 'Không có bình luận nào khớp bộ lọc hiện tại.'}
                </div>
              )}
            </>
          ) : (
            <div className="py-16 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              Chọn một bài viết ở cột bên trái để xem và duyệt bình luận.
            </div>
          )}
        </section>
      </div>

      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => {
          if (!busy) setRejectTarget(null);
        }}
        title="Từ chối bình luận"
        description={`Áp dụng cho ${rejectTarget?.length || 0} bình luận đã chọn (lý do có thể để trống).`}
        footer={
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => setRejectTarget(null)}
              className="rounded-lg border px-4 py-2 text-sm"
              style={{ borderColor: 'var(--border)' }}
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                if (!rejectTarget) return;
                await handleStatusChange(rejectTarget, 'rejected');
                setRejectTarget(null);
              }}
              className="rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              style={{ background: 'var(--error)' }}
            >
              Xác nhận từ chối
            </button>
          </>
        }
      >
        <div className="mb-3 flex flex-wrap gap-1.5">
          {['Nội dung không phù hợp', 'Ngôn từ thiếu chuẩn mực', 'Quảng cáo / Spam'].map(
            (sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => setRejectReason(sample)}
                className="rounded-full border px-2.5 py-1 text-xs hover:bg-[var(--hover)]"
                style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
              >
                {sample}
              </button>
            )
          )}
        </div>
        <textarea
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          rows={3}
          placeholder="Nhập lý do từ chối (không bắt buộc)..."
          className="w-full rounded-lg border p-3 text-sm outline-none"
          style={{
            background: 'var(--surface)',
            borderColor: 'var(--border)',
            color: 'var(--text)',
          }}
        />
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        onConfirm={async () => {
          if (!confirmAction) return;
          if (confirmAction.type === 'delete') await handleDelete(confirmAction.ids);
          else {
            await handleStatusChange(confirmAction.ids, 'approved');
            setConfirmAction(null);
          }
        }}
        loading={busy}
        danger={confirmAction?.type === 'delete'}
        title={confirmAction?.type === 'delete' ? 'Xóa bình luận?' : 'Duyệt tất cả bình luận?'}
        confirmText={confirmAction?.type === 'delete' ? 'Xóa' : 'Duyệt tất cả'}
      >
        <p>
          {confirmAction?.type === 'delete'
            ? `Bạn có chắc chắn muốn xóa ${confirmAction.ids.length} bình luận đã chọn?`
            : `Xác nhận duyệt ${confirmAction?.ids.length || 0} bình luận đang hiển thị?`}
        </p>
      </ConfirmDialog>
      <SpamKeywordsModal
        open={spamModalOpen}
        onClose={() => setSpamModalOpen(false)}
        onNotify={(type, message) => showToast(message, type)}
      />
    </div>
  );
}
