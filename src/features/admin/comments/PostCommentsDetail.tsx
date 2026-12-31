'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle,
  ChevronDown,
  ChevronLeft,
  ExternalLink,
  FileText,
  MessageSquare,
  MessageSquareOff,
  Reply,
  Send,
  ShieldAlert,
  X,
  XCircle,
} from 'lucide-react';

import {
  LIST_BUTTON_STYLES,
  ListActionBar,
  ListDataGrid,
  ListPage,
  ListPagination,
  ListSearchFilters,
  type ListDataGridColumn,
  type ListExtraAction,
  type ListSearchField,
} from '@/components/admin/list-management';
import { useAdminPageHeader } from '@/components/layout/admin/AdminPageHeaderContext';
import { useLocalizedNavigate } from '@/components/navigation/LocalizedLink';
import { useToast } from '@/components/ui';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Modal from '@/components/ui/Modal';
import { formatPostDateTime } from '@/features/posts/shared/utils/post-view';
import { commentService } from '@/services/comment.service';
import { postService } from '@/services/post.service';
import type { ResCommentDTO } from '@/types/comment.type';

const STATUS_META: Record<ResCommentDTO['status'], { label: string; className: string }> = {
  pending: { label: 'Chờ duyệt', className: 'text-warning font-medium' },
  approved: { label: 'Đã duyệt', className: 'text-success font-medium' },
  rejected: { label: 'Từ chối', className: 'text-error font-medium' },
  spam: { label: 'Spam', className: 'text-text-muted font-medium' },
};

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'Tất cả trạng thái' },
  { value: 'pending', label: 'Chờ duyệt' },
  { value: 'approved', label: 'Đã duyệt' },
  { value: 'rejected', label: 'Từ chối' },
  { value: 'spam', label: 'Spam' },
];

interface PostMeta {
  postId: number;
  title: string;
  slug?: string;
  summary?: string;
  allowComments: boolean;
}

interface FlattenedCommentRow {
  comment: ResCommentDTO;
  depth: number;
  childCount: number;
  isExpanded: boolean;
  parentHiddenStatus: ResCommentDTO['status'] | null;
}

const EMPTY_FILTERS = {
  content: '',
  author: '',
  status: 'ALL',
  fromDate: '',
  toDate: '',
};

export default function PostCommentsDetail() {
  const params = useParams<{ postId: string }>();
  const postId = Number(params?.postId);
  const isValidPostId = Number.isInteger(postId) && postId > 0;

  const navigate = useLocalizedNavigate();
  const toast = useToast();

  const [postMeta, setPostMeta] = useState<PostMeta | null>(null);
  const [comments, setComments] = useState<ResCommentDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [searchCollapsed, setSearchCollapsed] = useState(true);
  const [filterValues, setFilterValues] = useState<Record<string, string>>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<Record<string, string>>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({});
  const [expandedTreeIds, setExpandedTreeIds] = useState<Record<number, boolean>>({});
  const [summaryOpen, setSummaryOpen] = useState(false);

  const [replyTarget, setReplyTarget] = useState<ResCommentDTO | null>(null);
  const [replyText, setReplyText] = useState('');
  const [rejectTarget, setRejectTarget] = useState<number[] | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [approveAllIds, setApproveAllIds] = useState<number[] | null>(null);

  useAdminPageHeader({
    title: 'Quản lý bình luận bài viết',
    description: postMeta?.title
      ? `Bài viết: ${postMeta.title}`
      : isValidPostId
        ? `Bài viết #${postId}`
        : 'Bài viết không hợp lệ.',
  });

  const fetchData = useCallback(async () => {
    if (!isValidPostId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const [allComments, postDetail] = await Promise.all([
        commentService.getAllComments('ALL'),
        postService.getPostById(postId).catch(() => null),
      ]);

      const postComments = (Array.isArray(allComments) ? allComments : []).filter(
        (comment) => comment.postId === postId
      );
      setComments(postComments);

      if (postDetail) {
        setPostMeta({
          postId: postDetail.id,
          title: postDetail.title,
          slug: postDetail.slug,
          summary: postDetail.summary,
          allowComments: postDetail.allowComments !== false,
        });
      } else {
        setPostMeta({
          postId,
          title: `Bài viết #${postId}`,
          allowComments: true,
        });
      }
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : 'Không thể tải bình luận bài viết.');
    } finally {
      setLoading(false);
    }
  }, [isValidPostId, postId, toast]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const commentsById = useMemo(() => {
    const map = new Map<number, ResCommentDTO>();
    for (const comment of comments) map.set(comment.commentId, comment);
    return map;
  }, [comments]);

  const filterFields: ListSearchField[] = [
    {
      name: 'content',
      label: 'Nội dung',
      type: 'text',
      placeholder: 'Tìm theo nội dung bình luận...',
    },
    {
      name: 'author',
      label: 'Người gửi',
      type: 'text',
      placeholder: 'Tìm theo tên người gửi...',
    },
    {
      name: 'status',
      label: 'Trạng thái',
      type: 'select',
      options: STATUS_OPTIONS,
    },
    {
      name: 'fromDate',
      label: 'Từ ngày',
      type: 'date',
      max: filterValues.toDate || undefined,
    },
    {
      name: 'toDate',
      label: 'Đến ngày',
      type: 'date',
      min: filterValues.fromDate || undefined,
    },
  ];

  const filteredComments = useMemo(() => {
    const contentKw = (appliedFilters.content ?? '').trim().toLowerCase();
    const authorKw = (appliedFilters.author ?? '').trim().toLowerCase();
    const status = appliedFilters.status || 'ALL';
    const fromDate = appliedFilters.fromDate ?? '';
    const toDate = appliedFilters.toDate ?? '';

    return comments.filter((comment) => {
      if (status !== 'ALL' && comment.status !== status) return false;
      if (fromDate && comment.createdAt && comment.createdAt.slice(0, 10) < fromDate) return false;
      if (toDate && comment.createdAt && comment.createdAt.slice(0, 10) > toDate) return false;
      if (contentKw && !(comment.commentText ?? '').toLowerCase().includes(contentKw)) {
        return false;
      }
      if (authorKw && !(comment.author?.fullName ?? '').toLowerCase().includes(authorKw)) {
        return false;
      }
      return true;
    });
  }, [comments, appliedFilters]);

  const flattenedRows = useMemo<FlattenedCommentRow[]>(() => {
    const visibleIds = new Set(filteredComments.map((c) => c.commentId));
    const childrenMap = new Map<number, ResCommentDTO[]>();
    const roots: ResCommentDTO[] = [];

    for (const comment of filteredComments) {
      if (comment.parentId && visibleIds.has(comment.parentId)) {
        const list = childrenMap.get(comment.parentId) ?? [];
        list.push(comment);
        childrenMap.set(comment.parentId, list);
      } else {
        roots.push(comment);
      }
    }

    const result: FlattenedCommentRow[] = [];
    const visit = (item: ResCommentDTO, depth: number) => {
      const parent = item.parentId ? commentsById.get(item.parentId) : null;
      const parentHiddenStatus =
        parent && (parent.status === 'rejected' || parent.status === 'spam') ? parent.status : null;
      const children = childrenMap.get(item.commentId) ?? [];
      const isExpanded = Boolean(expandedTreeIds[item.commentId]);
      result.push({
        comment: item,
        depth,
        childCount: children.length,
        isExpanded,
        parentHiddenStatus,
      });
      if (isExpanded) {
        for (const child of children) {
          visit(child, depth + 1);
        }
      }
    };

    for (const root of roots) {
      visit(root, 0);
    }

    return result;
  }, [filteredComments, commentsById, expandedTreeIds]);

  const totalPages = Math.max(1, Math.ceil(flattenedRows.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const pagedRows = useMemo(
    () => flattenedRows.slice(startIndex, startIndex + pageSize),
    [flattenedRows, startIndex, pageSize]
  );

  const visibleIds = useMemo(
    () => new Set(pagedRows.map((row) => row.comment.commentId)),
    [pagedRows]
  );
  const validSelectedIds = useMemo(
    () => selectedIds.filter((id) => visibleIds.has(id)),
    [selectedIds, visibleIds]
  );
  const pendingInView = useMemo(
    () => filteredComments.filter((c) => c.status === 'pending').map((c) => c.commentId),
    [filteredComments]
  );

  const handleStatusChange = async (ids: number[], status: ResCommentDTO['status']) => {
    if (ids.length === 0 || busy) return;
    setBusy(true);
    try {
      await Promise.all(ids.map((id) => commentService.changeStatus(id, status)));
      setSelectedIds([]);
      toast.success(`Đã cập nhật ${ids.length} bình luận sang ${STATUS_META[status].label}.`);
      await fetchData();
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : 'Cập nhật thất bại.');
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
      setExpandedTreeIds((prev) => ({ ...prev, [replyTarget.commentId]: true }));
      setReplyTarget(null);
      setReplyText('');
      toast.success('Đã gửi phản hồi (hiển thị ngay).');
      await fetchData();
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : 'Không thể gửi phản hồi.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleAllowComments = async () => {
    if (!postMeta || busy) return;
    const nextValue = !postMeta.allowComments;
    setBusy(true);
    try {
      const res = await fetch(`/api/v1/posts/${postMeta.postId}/allow-comments`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ allowComments: nextValue }),
      });
      if (!res.ok) throw new Error('Không thể cập nhật trạng thái bình luận.');
      setPostMeta((prev) => (prev ? { ...prev, allowComments: nextValue } : prev));
      toast.success(
        nextValue ? 'Đã bật bình luận cho bài viết.' : 'Đã tắt bình luận cho bài viết.'
      );
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : 'Lỗi cập nhật trạng thái.');
    } finally {
      setBusy(false);
    }
  };

  const requireSelection = (action: (ids: number[]) => void, actionLabel: string) => {
    if (validSelectedIds.length === 0) {
      toast.warning(`Vui lòng chọn ít nhất 1 bình luận để ${actionLabel}.`);
      return;
    }
    action(validSelectedIds);
  };

  const extraActions: ListExtraAction[] = [
    {
      key: 'back',
      label: 'Quay lại',
      icon: ArrowLeft,
      variant: 'primary',
      style: LIST_BUTTON_STYLES.secondary,
      onClick: () => navigate('/admin/binh-luan'),
    },
    {
      key: 'approve',
      label: 'Duyệt',
      icon: CheckCircle,
      variant: 'primary',
      style: LIST_BUTTON_STYLES.success,
      onClick: () => requireSelection((ids) => void handleStatusChange(ids, 'approved'), 'duyệt'),
    },
    {
      key: 'reject',
      label: 'Từ chối',
      icon: XCircle,
      variant: 'primary',
      style: LIST_BUTTON_STYLES.danger,
      onClick: () =>
        requireSelection((ids) => {
          setRejectTarget(ids);
          setRejectReason('');
        }, 'từ chối'),
    },
    {
      key: 'spam',
      label: 'Spam',
      icon: ShieldAlert,
      variant: 'primary',
      style: LIST_BUTTON_STYLES.warning,
      onClick: () =>
        requireSelection((ids) => void handleStatusChange(ids, 'spam'), 'đánh dấu Spam'),
    },
    {
      key: 'reply',
      label: 'Trả lời',
      icon: Reply,
      variant: 'primary',
      style: LIST_BUTTON_STYLES.info,
      onClick: () => {
        if (validSelectedIds.length !== 1) {
          toast.warning('Vui lòng chọn đúng 1 bình luận để trả lời.');
          return;
        }
        const target = commentsById.get(validSelectedIds[0]);
        if (target) {
          setReplyTarget(target);
          setReplyText('');
        }
      },
    },
    {
      key: 'approve-all',
      label: `Duyệt tất cả (${pendingInView.length})`,
      icon: CheckCircle,
      variant: 'primary',
      style: LIST_BUTTON_STYLES.blue,
      disabled: pendingInView.length === 0,
      disabledReason: 'Không có bình luận chờ duyệt nào đang hiển thị.',
      onClick: () => setApproveAllIds(pendingInView),
    },
    {
      key: 'toggle-allow-comments',
      label: postMeta?.allowComments === false ? 'Bật bình luận' : 'Tắt bình luận',
      icon: postMeta?.allowComments === false ? MessageSquare : MessageSquareOff,
      variant: 'primary',
      style:
        postMeta?.allowComments === false ? LIST_BUTTON_STYLES.success : LIST_BUTTON_STYLES.orange,
      disabled: !postMeta,
      disabledReason: 'Chưa tải xong thông tin bài viết.',
      onClick: () => void handleToggleAllowComments(),
    },
    {
      key: 'summary',
      label: 'Tóm tắt',
      icon: FileText,
      variant: 'primary',
      style: LIST_BUTTON_STYLES.purple,
      onClick: () => setSummaryOpen((open) => !open),
    },
    {
      key: 'view-post',
      label: 'Xem bài',
      icon: ExternalLink,
      variant: 'primary',
      style: LIST_BUTTON_STYLES.aqua,
      disabled: !postMeta?.slug,
      disabledReason: 'Bài viết chưa có đường dẫn công khai.',
      onClick: () => {
        if (postMeta?.slug) {
          window.open(`/vi/bai-viet/${postMeta.slug}`, '_blank', 'noopener,noreferrer');
        }
      },
    },
  ];

  const toggleExpandTree = (commentId: number) => {
    setExpandedTreeIds((prev) => ({
      ...prev,
      [commentId]: !prev[commentId],
    }));
  };

  const columns: ListDataGridColumn<FlattenedCommentRow>[] = [
    {
      key: 'index',
      header: 'STT',
      align: 'center',
      render: (_row, index) => index + 1,
    },
    {
      key: 'author',
      header: 'Người gửi',
      className: 'w-48',
      align: 'left',
      render: ({ comment, depth, childCount }) => {
        const metaParts = [
          depth > 0 && comment.parentId ? `Trả lời #${comment.parentId}` : `#${comment.commentId}`,
        ];
        if (childCount > 0) {
          metaParts.push(`${childCount} phản hồi`);
        }

        return (
          <div
            className={`min-w-0 ${depth > 0 ? 'border-l-2 border-border pl-2' : ''}`}
            style={depth > 0 ? { marginLeft: `${Math.min(depth - 1, 4) * 14}px` } : undefined}
          >
            <span
              className="block truncate text-sm text-text"
              title={comment.author?.fullName || 'Người dùng'}
            >
              {comment.author?.fullName || 'Người dùng'}
            </span>
            <span className="block truncate text-xs text-text-muted">{metaParts.join(' · ')}</span>
          </div>
        );
      },
    },
    {
      key: 'content',
      header: 'Nội dung',
      className: 'min-w-[260px]',
      align: 'left',
      render: ({ comment, depth, parentHiddenStatus }) => {
        const isLong = (comment.commentText?.length ?? 0) > 180;
        const expanded = Boolean(expandedIds[comment.commentId]);
        const text =
          isLong && !expanded ? `${comment.commentText.slice(0, 180)}...` : comment.commentText;

        return (
          <div
            className={`min-w-0 ${depth > 0 ? 'border-l-2 border-border pl-2.5' : ''}`}
            style={depth > 0 ? { marginLeft: `${Math.min(depth - 1, 4) * 20}px` } : undefined}
          >
            <p className="break-words whitespace-pre-wrap text-sm text-text">{text}</p>
            {isLong && (
              <button
                type="button"
                onClick={() =>
                  setExpandedIds((prev) => ({ ...prev, [comment.commentId]: !expanded }))
                }
                className="mt-0.5 text-xs font-medium text-primary hover:underline"
              >
                {expanded ? 'Thu gọn' : 'Xem thêm'}
              </button>
            )}
            {parentHiddenStatus && (
              <p className="mt-0.5 text-xs text-warning">
                Bình luận cha đang ở trạng thái {STATUS_META[parentHiddenStatus].label}.
              </p>
            )}
          </div>
        );
      },
    },
    {
      key: 'createdAt',
      header: 'Thời gian',
      className: 'w-44',
      align: 'center',
      nowrap: true,
      render: ({ comment }) => (
        <span className="text-sm text-text-secondary">{formatPostDateTime(comment.createdAt)}</span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      className: 'w-28',
      align: 'center',
      nowrap: true,
      render: ({ comment }) => {
        const meta = STATUS_META[comment.status] ?? STATUS_META.pending;
        return <span className={`text-sm ${meta.className}`}>{meta.label}</span>;
      },
    },
    {
      key: 'expand',
      header: '',
      className: 'w-12',
      headerClassName: 'w-12 px-1',
      align: 'center',
      render: ({ comment, childCount, isExpanded }) => {
        if (childCount === 0) return null;

        return (
          <button
            type="button"
            onClick={() => toggleExpandTree(comment.commentId)}
            aria-expanded={isExpanded}
            aria-label={
              isExpanded ? `Thu gọn ${childCount} phản hồi` : `Mở rộng ${childCount} phản hồi`
            }
            title={isExpanded ? `Thu gọn ${childCount} phản hồi` : `Mở rộng ${childCount} phản hồi`}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-text-secondary transition-colors hover:bg-hover hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            {isExpanded ? (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        );
      },
    },
  ];

  if (!isValidPostId) {
    return (
      <ListPage>
        <div className="flex flex-col items-center justify-center rounded-lg border border-border bg-surface p-8 text-center">
          <p className="text-sm font-medium text-text">Mã bài viết không hợp lệ.</p>
          <Button
            type="button"
            size="compact"
            onClick={() => navigate('/admin/binh-luan')}
            style={LIST_BUTTON_STYLES.secondary}
            className="mt-4 hover:brightness-90"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Quay lại danh sách
          </Button>
        </div>
      </ListPage>
    );
  }

  return (
    <ListPage>
      <div className="flex w-full justify-end">
        <ListActionBar
          selectedCount={validSelectedIds.length}
          busy={busy}
          showImport={false}
          showExport={false}
          extraActions={extraActions}
        />
      </div>

      {summaryOpen && (
        <div className="rounded-lg border border-border bg-surface px-4 py-3 text-sm text-text-secondary">
          <div className="mb-1 flex items-center justify-between font-semibold text-text">
            <span>Tóm tắt bài viết</span>
            <button
              type="button"
              onClick={() => setSummaryOpen(false)}
              aria-label="Đóng tóm tắt"
              className="text-text-muted hover:text-text"
            >
              <X size={15} />
            </button>
          </div>
          <p>{postMeta?.summary || 'Bài viết chưa có tóm tắt.'}</p>
        </div>
      )}

      <ListSearchFilters
        fields={filterFields}
        values={filterValues}
        onChange={(name, value) => setFilterValues((prev) => ({ ...prev, [name]: value }))}
        onSearch={() => {
          if (
            filterValues.fromDate &&
            filterValues.toDate &&
            filterValues.fromDate > filterValues.toDate
          ) {
            toast.warning('Từ ngày không được lớn hơn Đến ngày.');
            return;
          }
          setAppliedFilters({ ...filterValues });
          setSelectedIds([]);
          setPage(1);
        }}
        onReset={() => {
          setFilterValues(EMPTY_FILTERS);
          setAppliedFilters(EMPTY_FILTERS);
          setSelectedIds([]);
          setPage(1);
        }}
        collapsed={searchCollapsed}
        onToggleCollapsed={() => setSearchCollapsed((current) => !current)}
        compactFieldName="content"
        compactPlaceholder="Tìm theo nội dung bình luận..."
      />

      <ListDataGrid
        rows={pagedRows}
        columns={columns}
        rowKey={(row) => row.comment.commentId}
        loading={loading}
        emptyText="Không có bình luận nào khớp bộ lọc hiện tại."
        startIndex={startIndex}
        selectedRowKeys={validSelectedIds}
        minWidth="920px"
        onToggleRow={(rowKey) => {
          const id = Number(rowKey);
          setSelectedIds((current) => {
            const active = current.filter((item) => visibleIds.has(item));
            return active.includes(id) ? active.filter((item) => item !== id) : [...active, id];
          });
        }}
        onTogglePage={(checked) => {
          setSelectedIds(checked ? pagedRows.map((row) => row.comment.commentId) : []);
        }}
      />

      <ListPagination
        totalItems={flattenedRows.length}
        page={currentPage}
        pageSize={pageSize}
        totalPages={totalPages}
        onPageChange={(nextPage) => {
          setSelectedIds([]);
          setPage(nextPage);
        }}
        onPageSizeChange={(nextSize) => {
          setSelectedIds([]);
          setPageSize(nextSize);
          setPage(1);
        }}
      />

      {/* REPLY MODAL */}
      <Modal
        open={Boolean(replyTarget)}
        onClose={() => {
          if (!busy) setReplyTarget(null);
        }}
        size="md"
        title="Trả lời bình luận"
        description={
          replyTarget
            ? `Phản hồi cho ${replyTarget.author?.fullName || 'Người dùng'} (#${replyTarget.commentId})`
            : undefined
        }
        footer={
          <>
            <Button
              type="button"
              size="compact"
              disabled={busy}
              onClick={() => setReplyTarget(null)}
              style={LIST_BUTTON_STYLES.secondary}
              className="hover:brightness-90"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              form="comment-reply-form"
              size="compact"
              disabled={busy || !replyText.trim()}
              style={LIST_BUTTON_STYLES.primary}
              className="hover:brightness-90"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              {busy ? 'Đang gửi...' : 'Gửi phản hồi'}
            </Button>
          </>
        }
      >
        {replyTarget && (
          <div className="mb-3 rounded-md border border-border bg-surface-secondary px-3 py-2 text-xs text-text-secondary">
            {replyTarget.commentText}
          </div>
        )}
        <form id="comment-reply-form" onSubmit={handleReplySubmit}>
          <textarea
            value={replyText}
            onChange={(event) => setReplyText(event.target.value)}
            rows={4}
            placeholder="Nhập phản hồi quản trị viên..."
            className="
              w-full rounded-lg border border-border bg-surface p-3 text-sm text-text
              outline-none transition placeholder:text-text-placeholder
              focus:border-primary focus:ring-2 focus:ring-primary/20
            "
            required
          />
        </form>
      </Modal>

      {/* REJECT MODAL */}
      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => {
          if (!busy) setRejectTarget(null);
        }}
        size="md"
        title="Từ chối bình luận"
        description={`Áp dụng cho ${rejectTarget?.length || 0} bình luận đã chọn (lý do có thể để trống).`}
        footer={
          <>
            <Button
              type="button"
              size="compact"
              disabled={busy}
              onClick={() => setRejectTarget(null)}
              style={LIST_BUTTON_STYLES.secondary}
              className="hover:brightness-90"
            >
              Hủy
            </Button>
            <Button
              type="button"
              size="compact"
              disabled={busy}
              onClick={async () => {
                if (!rejectTarget) return;
                await handleStatusChange(rejectTarget, 'rejected');
                setRejectTarget(null);
              }}
              style={LIST_BUTTON_STYLES.danger}
              className="hover:brightness-90"
            >
              {busy ? 'Đang xử lý...' : 'Xác nhận từ chối'}
            </Button>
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
                className="rounded-md border border-border bg-surface-secondary px-2.5 py-1 text-xs font-medium text-text-secondary transition-colors hover:bg-hover hover:text-text"
              >
                {sample}
              </button>
            )
          )}
        </div>
        <textarea
          value={rejectReason}
          onChange={(event) => setRejectReason(event.target.value)}
          rows={3}
          placeholder="Nhập lý do từ chối (không bắt buộc)..."
          className="
            w-full rounded-lg border border-border bg-surface p-3 text-sm text-text
            outline-none transition placeholder:text-text-placeholder
            focus:border-primary focus:ring-2 focus:ring-primary/20
          "
        />
      </Modal>

      <ConfirmDialog
        open={Boolean(approveAllIds)}
        onClose={() => setApproveAllIds(null)}
        onConfirm={async () => {
          if (!approveAllIds) return;
          await handleStatusChange(approveAllIds, 'approved');
          setApproveAllIds(null);
        }}
        loading={busy}
        title="Duyệt tất cả bình luận?"
        confirmText="Duyệt tất cả"
      >
        <p>Xác nhận duyệt {approveAllIds?.length || 0} bình luận đang hiển thị?</p>
      </ConfirmDialog>
    </ListPage>
  );
}
