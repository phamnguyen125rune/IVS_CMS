'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { MessageSquare, MessageSquareOff, ShieldAlert } from 'lucide-react';

import {
  LIST_BUTTON_STYLES,
  ListActionBar,
  ListDataGrid,
  ListPage,
  ListPagination,
  ListSearchFilters,
  ListTabs,
  type ListDataGridColumn,
  type ListExtraAction,
  type ListSearchField,
  type ListTabItem,
} from '@/components/admin/list-management';
import { useAdminPageHeader } from '@/components/layout/admin/AdminPageHeaderContext';
import { useLocalizedNavigate } from '@/components/navigation/LocalizedLink';
import { useToast } from '@/components/ui';
import { commentService } from '@/services/comment.service';
import { postService } from '@/services/post.service';
import type { ResCommentDTO } from '@/types/comment.type';
import type { ResPostListDTO } from '@/types/post.type';

import SpamKeywordsModal from './components/SpamKeywordsModal';

type PostTab = 'all' | 'has_pending' | 'has_comments' | 'closed';

interface PostCommentSummaryRow {
  postId: number;
  title: string;
  slug?: string;
  allowComments: boolean;
  totalCount: number;
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  spamCount: number;
}

const FILTER_FIELDS: ListSearchField[] = [
  {
    name: 'keyword',
    label: 'Bài viết',
    type: 'text',
    placeholder: 'Tìm theo tiêu đề bài viết...',
  },
];

export default function CommentApproval() {
  useAdminPageHeader({
    title: 'Quản lý bình luận',
    description: 'Danh sách bài viết và tổng quan bình luận trong hệ thống.',
  });

  const navigate = useLocalizedNavigate();
  const toast = useToast();
  const searchParams = useSearchParams();
  const queryPostId = searchParams.get('postId') ? Number(searchParams.get('postId')) : null;

  const [allComments, setAllComments] = useState<ResCommentDTO[]>([]);
  const [postsMap, setPostsMap] = useState<Record<number, ResPostListDTO>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [activeTab, setActiveTab] = useState<PostTab>('all');
  const [filterValues, setFilterValues] = useState<Record<string, string>>({ keyword: '' });
  const [appliedKeyword, setAppliedKeyword] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [spamModalOpen, setSpamModalOpen] = useState(false);

  // Chuyển hướng các liên kết cũ có ?postId= sang trang chi tiết mới
  useEffect(() => {
    if (queryPostId && Number.isInteger(queryPostId) && queryPostId > 0) {
      navigate(`/admin/binh-luan/${queryPostId}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryPostId]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [commentsData, postsData] = await Promise.all([
        commentService.getAllComments('ALL'),
        postService.getPosts({}, 1, 100),
      ]);
      setAllComments(Array.isArray(commentsData) ? commentsData : []);
      const map: Record<number, ResPostListDTO> = {};
      for (const post of postsData.result || []) {
        map[post.id] = post;
      }
      setPostsMap(map);
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : 'Không thể tải dữ liệu bình luận.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const allRows = useMemo<PostCommentSummaryRow[]>(() => {
    const grouped = new Map<number, ResCommentDTO[]>();
    for (const postIdStr of Object.keys(postsMap)) {
      grouped.set(Number(postIdStr), []);
    }
    for (const comment of allComments) {
      const list = grouped.get(comment.postId) ?? [];
      list.push(comment);
      grouped.set(comment.postId, list);
    }

    const rows: PostCommentSummaryRow[] = [];
    for (const [postId, comments] of grouped.entries()) {
      const post = postsMap[postId];
      rows.push({
        postId,
        title: post?.title || `Bài viết #${postId}`,
        slug: post?.slug,
        allowComments: post?.allowComments !== false,
        totalCount: comments.length,
        pendingCount: comments.filter((c) => c.status === 'pending').length,
        approvedCount: comments.filter((c) => c.status === 'approved').length,
        rejectedCount: comments.filter((c) => c.status === 'rejected').length,
        spamCount: comments.filter((c) => c.status === 'spam').length,
      });
    }

    return rows.sort((a, b) => b.pendingCount - a.pendingCount || b.totalCount - a.totalCount);
  }, [allComments, postsMap]);

  const tabCounts = useMemo(
    () => ({
      all: allRows.length,
      has_pending: allRows.filter((row) => row.pendingCount > 0).length,
      has_comments: allRows.filter((row) => row.totalCount > 0).length,
      closed: allRows.filter((row) => !row.allowComments).length,
    }),
    [allRows]
  );

  const tabs: ListTabItem[] = [
    { key: 'all', label: 'Tất cả bài viết', count: tabCounts.all },
    { key: 'has_pending', label: 'Có chờ duyệt', count: tabCounts.has_pending },
    { key: 'has_comments', label: 'Có bình luận', count: tabCounts.has_comments },
    { key: 'closed', label: 'Đã tắt bình luận', count: tabCounts.closed },
  ];

  const filteredRows = useMemo(() => {
    const kw = appliedKeyword.trim().toLowerCase();
    return allRows.filter((row) => {
      if (activeTab === 'has_pending' && row.pendingCount === 0) return false;
      if (activeTab === 'has_comments' && row.totalCount === 0) return false;
      if (activeTab === 'closed' && row.allowComments) return false;
      if (kw && !row.title.toLowerCase().includes(kw)) return false;
      return true;
    });
  }, [allRows, activeTab, appliedKeyword]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const pagedRows = useMemo(
    () => filteredRows.slice(startIndex, startIndex + pageSize),
    [filteredRows, startIndex, pageSize]
  );

  const visibleIds = useMemo(() => new Set(pagedRows.map((row) => row.postId)), [pagedRows]);
  const validSelectedIds = useMemo(
    () => selectedIds.filter((id) => visibleIds.has(id)),
    [selectedIds, visibleIds]
  );

  const handleOpenDetail = () => {
    if (validSelectedIds.length !== 1) {
      toast.warning('Vui lòng chọn đúng 1 bài viết để xem chi tiết bình luận.');
      return;
    }
    navigate(`/admin/binh-luan/${validSelectedIds[0]}`);
  };

  const handleSetAllowComments = async (allowComments: boolean) => {
    const actionLabel = allowComments ? 'bật bình luận' : 'tắt bình luận';
    if (validSelectedIds.length === 0) {
      toast.warning(`Vui lòng chọn ít nhất 1 bài viết để ${actionLabel}.`);
      return;
    }
    if (busy) return;

    const targetIds = validSelectedIds.filter((id) => {
      const row = allRows.find((item) => item.postId === id);
      return row && row.allowComments !== allowComments;
    });

    if (targetIds.length === 0) {
      toast.warning(
        allowComments
          ? 'Các bài viết đã chọn đều đang bật bình luận.'
          : 'Các bài viết đã chọn đều đang tắt bình luận.'
      );
      return;
    }

    setBusy(true);
    try {
      const results = await Promise.allSettled(
        targetIds.map(async (id) => {
          const res = await fetch(`/api/v1/posts/${id}/allow-comments`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ allowComments }),
          });
          if (!res.ok) throw new Error(`Không thể ${actionLabel} cho bài viết #${id}`);
          return id;
        })
      );

      const succeededIds = results.flatMap((result) =>
        result.status === 'fulfilled' ? [result.value] : []
      );
      const failedCount = results.length - succeededIds.length;

      if (succeededIds.length > 0) {
        setPostsMap((prev) => {
          const next = { ...prev };
          for (const id of succeededIds) {
            if (next[id]) {
              next[id] = { ...next[id], allowComments };
            }
          }
          return next;
        });
      }

      if (failedCount === 0) {
        toast.success(`Đã ${actionLabel} cho ${succeededIds.length} bài viết.`);
      } else if (succeededIds.length === 0) {
        toast.error(`Không thể ${actionLabel} cho các bài viết đã chọn.`);
      } else {
        toast.error(
          `Đã ${actionLabel} ${succeededIds.length} bài viết; ${failedCount} bài viết thất bại.`
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const extraActions: ListExtraAction[] = [
    {
      key: 'enable-comments',
      label: 'Bật bình luận',
      icon: MessageSquare,
      variant: 'primary',
      style: LIST_BUTTON_STYLES.success,
      onClick: () => void handleSetAllowComments(true),
    },
    {
      key: 'disable-comments',
      label: 'Tắt bình luận',
      icon: MessageSquareOff,
      variant: 'primary',
      style: LIST_BUTTON_STYLES.danger,
      onClick: () => void handleSetAllowComments(false),
    },
    {
      key: 'spam-settings',
      label: 'Cài đặt lọc spam',
      icon: ShieldAlert,
      variant: 'primary',
      style: LIST_BUTTON_STYLES.warning,
      onClick: () => setSpamModalOpen(true),
    },
  ];

  const columns: ListDataGridColumn<PostCommentSummaryRow>[] = [
    {
      key: 'index',
      header: 'STT',
      align: 'center',
      render: (_row, index) => index + 1,
    },
    {
      key: 'title',
      header: 'Bài viết',
      className: 'min-w-[260px]',
      align: 'left',
      render: (row) => (
        <div className="min-w-0">
          <div className="truncate text-sm text-text" title={row.title}>
            {row.title}
          </div>
          {row.slug && (
            <div className="truncate text-xs text-text-muted" title={row.slug}>
              {row.slug}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'totalCount',
      header: 'Tổng BL',
      className: 'w-24',
      align: 'center',
      nowrap: true,
      render: (row) => <span className="tabular-nums text-text">{row.totalCount}</span>,
    },
    {
      key: 'pendingCount',
      header: 'Chờ duyệt',
      className: 'w-28',
      align: 'center',
      nowrap: true,
      render: (row) => (
        <span
          className={`tabular-nums ${
            row.pendingCount > 0 ? 'font-medium text-warning' : 'text-text-muted'
          }`}
        >
          {row.pendingCount}
        </span>
      ),
    },
    {
      key: 'approvedCount',
      header: 'Đã duyệt',
      className: 'w-24',
      align: 'center',
      nowrap: true,
      render: (row) => (
        <span className="tabular-nums text-text-secondary">{row.approvedCount}</span>
      ),
    },
    {
      key: 'rejectedCount',
      header: 'Từ chối',
      className: 'w-24',
      align: 'center',
      nowrap: true,
      render: (row) => (
        <span className="tabular-nums text-text-secondary">{row.rejectedCount}</span>
      ),
    },
    {
      key: 'spamCount',
      header: 'Spam',
      className: 'w-20',
      align: 'center',
      nowrap: true,
      render: (row) => <span className="tabular-nums text-text-secondary">{row.spamCount}</span>,
    },
    {
      key: 'allowComments',
      header: 'Bình luận',
      className: 'w-28',
      align: 'center',
      nowrap: true,
      render: (row) => (
        <span className={row.allowComments ? 'text-success' : 'text-text-muted'}>
          {row.allowComments ? 'Đang bật' : 'Đã tắt'}
        </span>
      ),
    },
  ];

  return (
    <ListPage>
      <div className="flex w-full justify-end">
        <ListActionBar
          selectedCount={validSelectedIds.length}
          busy={busy}
          showImport={false}
          onView={handleOpenDetail}
          extraActions={extraActions}
        />
      </div>

      <ListSearchFilters
        fields={FILTER_FIELDS}
        values={filterValues}
        tabs={
          <ListTabs
            label="Phân loại bài viết theo bình luận"
            tabs={tabs}
            activeTab={activeTab}
            onChange={(nextTab) => {
              setActiveTab(nextTab as PostTab);
              setSelectedIds([]);
              setPage(1);
            }}
          />
        }
        onChange={(name, value) => setFilterValues((prev) => ({ ...prev, [name]: value }))}
        onSearch={() => {
          setAppliedKeyword(filterValues.keyword ?? '');
          setSelectedIds([]);
          setPage(1);
        }}
        onReset={() => {
          setFilterValues({ keyword: '' });
          setAppliedKeyword('');
          setSelectedIds([]);
          setPage(1);
        }}
        collapsed
        compactFieldName="keyword"
        compactPlaceholder="Tìm theo tên bài viết..."
      />

      <ListDataGrid
        rows={pagedRows}
        columns={columns}
        rowKey={(row) => row.postId}
        loading={loading}
        emptyText="Không có bài viết nào phù hợp với bộ lọc."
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
          setSelectedIds(checked ? pagedRows.map((row) => row.postId) : []);
        }}
      />

      <ListPagination
        totalItems={filteredRows.length}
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

      <SpamKeywordsModal
        open={spamModalOpen}
        onClose={() => setSpamModalOpen(false)}
        onNotify={(type, message) => {
          if (type === 'success') toast.success(message);
          else toast.error(message);
        }}
      />
    </ListPage>
  );
}
