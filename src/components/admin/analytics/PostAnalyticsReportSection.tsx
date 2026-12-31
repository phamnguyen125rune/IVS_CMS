'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ExternalLink, RefreshCw } from 'lucide-react';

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
import { useToast } from '@/components/ui';
import type { PostAnalyticsReportItem, PostAnalyticsReportResponse } from '@/types/analytics.type';

interface PostAnalyticsReportSectionProps {
  onSelectPost: (postId: number, title: string) => void;
}

interface FilterState {
  keyword: string;
  categoryId: string;
  fromDate: string;
  toDate: string;
  sortBy: string;
  sortDirection: 'ASC' | 'DESC';
}

const DEFAULT_FILTERS: FilterState = {
  keyword: '',
  categoryId: '',
  fromDate: '',
  toDate: '',
  sortBy: 'pageViews',
  sortDirection: 'DESC',
};

const CATEGORY_OPTIONS = [
  { value: '', label: 'Tất cả danh mục' },
  { value: '1', label: 'Tuyển dụng' },
  { value: '2', label: 'Phát triển phần mềm' },
  { value: '3', label: 'Trí tuệ nhân tạo' },
  { value: '7', label: 'Chuyển đổi số' },
  { value: '8', label: 'Xu hướng công nghệ' },
];

const SORT_BY_OPTIONS = [
  { value: 'pageViews', label: 'Lượt xem' },
  { value: 'totalUsers', label: 'Người dùng' },
  { value: 'sessions', label: 'Phiên' },
  { value: 'commentCount', label: 'Bình luận' },
  { value: 'averageEngagementTime', label: 'Thời gian đọc TB' },
  { value: 'engagementRate', label: 'Tỉ lệ tương tác' },
  { value: 'publishedAt', label: 'Ngày xuất bản' },
];

const SORT_DIRECTION_OPTIONS = [
  { value: 'DESC', label: 'Giảm dần' },
  { value: 'ASC', label: 'Tăng dần' },
];

function formatSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function PostAnalyticsReportSection({
  onSelectPost,
}: PostAnalyticsReportSectionProps) {
  const toast = useToast();
  const [data, setData] = useState<PostAnalyticsReportResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [draftFilters, setDraftFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [searchCollapsed, setSearchCollapsed] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        page: String(page),
        size: String(pageSize),
        sortBy: appliedFilters.sortBy,
        sortDirection: appliedFilters.sortDirection,
      });
      if (appliedFilters.keyword.trim()) params.set('keyword', appliedFilters.keyword.trim());
      if (appliedFilters.categoryId) params.set('categoryId', appliedFilters.categoryId);
      if (appliedFilters.fromDate) params.set('fromDate', appliedFilters.fromDate);
      if (appliedFilters.toDate) params.set('toDate', appliedFilters.toDate);

      const res = await fetch(`/api/v1/admin/analytics/posts?${params.toString()}`, {
        cache: 'no-store',
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.message || 'Không thể tải báo cáo bài viết');
      }
      const report = (await res.json()) as PostAnalyticsReportResponse;
      if (report.size && report.size > 0 && report.size !== pageSize) {
        setPageSize(report.size);
        setPage(1);
        return;
      }
      setData(report);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không thể tải báo cáo bài viết');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, appliedFilters]);

  useEffect(() => {
    void fetchReport();
  }, [fetchReport]);

  const items = useMemo<PostAnalyticsReportItem[]>(() => data?.items ?? [], [data]);
  const visibleIds = useMemo(() => new Set(items.map((item) => item.postId)), [items]);
  const validSelectedIds = useMemo(
    () => selectedIds.filter((id) => visibleIds.has(id)),
    [selectedIds, visibleIds]
  );
  const selectedItems = useMemo(
    () => items.filter((item) => validSelectedIds.includes(item.postId)),
    [items, validSelectedIds]
  );

  const summary = useMemo(() => {
    const views = items.reduce((s, i) => s + i.pageViews, 0);
    const users = items.reduce((s, i) => s + i.totalUsers, 0);
    const sessions = items.reduce((s, i) => s + i.sessions, 0);
    const comments = items.reduce((s, i) => s + (i.commentCount ?? 0), 0);
    const avgTime =
      items.length > 0
        ? Math.round(items.reduce((s, i) => s + i.averageEngagementTime, 0) / items.length)
        : 0;
    return { views, users, sessions, comments, avgTime };
  }, [items]);

  const handleUpdateFilter = (name: string, value: string) => {
    setDraftFilters((prev) => ({ ...prev, [name]: value }));
  };

  const handleSearch = () => {
    if (
      draftFilters.fromDate &&
      draftFilters.toDate &&
      draftFilters.fromDate > draftFilters.toDate
    ) {
      toast.warning('Ngày bắt đầu không được lớn hơn ngày kết thúc.');
      return;
    }
    setSelectedIds([]);
    setPage(1);
    setAppliedFilters({ ...draftFilters });
  };

  const handleReset = () => {
    setDraftFilters(DEFAULT_FILTERS);
    setAppliedFilters(DEFAULT_FILTERS);
    setSelectedIds([]);
    setPage(1);
    setPageSize(10);
  };

  const getReportFileName = () => {
    const today = new Date().toISOString().slice(0, 10);
    return `bao-cao-thong-ke-bai-viet-${today}`;
  };

  const buildReportHtml = () => {
    const nowStr = new Date().toLocaleString('vi-VN');
    const fileName = getReportFileName();
    const dateRangeStr =
      appliedFilters.fromDate || appliedFilters.toDate
        ? `${appliedFilters.fromDate || '...'} đến ${appliedFilters.toDate || '...'}`
        : '30 ngày gần nhất';

    const rowsHtml = items
      .map(
        (i, idx) => `
      <tr>
        <td style="text-align:center;">${(page - 1) * pageSize + idx + 1}</td>
        <td style="text-align:center;">${i.postId}</td>
        <td>${(i.title || '').replace(/</g, '&lt;')}</td>
        <td>/${i.slug}</td>
        <td style="text-align:center;">${i.publishedAt ? i.publishedAt.slice(0, 10) : '—'}</td>
        <td style="text-align:right;">${i.pageViews}</td>
        <td style="text-align:right;">${i.totalUsers}</td>
        <td style="text-align:right;">${i.sessions}</td>
        <td style="text-align:right;">${i.commentCount ?? 0}</td>
        <td style="text-align:center;">${formatSec(i.averageEngagementTime)}</td>
        <td style="text-align:right;">${i.engagementRate}%</td>
      </tr>`
      )
      .join('');

    return `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8" />
        <title>${fileName}</title>
        <style>
          @page { size: A4 landscape; margin: 12mm; }
          body { font-family: Arial, sans-serif; font-size: 12px; color: #111; }
          table { width: 100%; border-collapse: collapse; margin-top: 8px; }
          th, td { border: 1px solid #cbd5e1; padding: 6px 8px; }
          th { background-color: #f1f5f9; font-weight: bold; }
        </style>
      </head>
      <body>
        <div style="text-align:center;font-size:16px;font-weight:bold;margin-bottom:6px;">BÁO CÁO THỐNG KÊ HIỆU QUẢ BÀI VIẾT</div>
        <div style="font-size:12px;margin-bottom:2px;">Ngày xuất báo cáo: ${nowStr}</div>
        <div style="font-size:12px;margin-bottom:10px;">Khoảng thời gian: ${dateRangeStr} | Từ khóa: ${appliedFilters.keyword || 'Tất cả'} | Tổng bài viết: ${data?.totalElements ?? items.length}</div>
        <table>
          <thead>
            <tr>
              <th>STT</th>
              <th>ID</th>
              <th>Tiêu đề bài viết</th>
              <th>Đường dẫn (Slug)</th>
              <th>Ngày xuất bản</th>
              <th>Lượt xem</th>
              <th>Người dùng</th>
              <th>Phiên</th>
              <th>Bình luận</th>
              <th>TG đọc TB</th>
              <th>Tỉ lệ tương tác</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
            <tr style="font-weight:bold;background-color:#f8fafc;">
              <td colspan="5" style="text-align:right;">Tổng trang hiện tại</td>
              <td style="text-align:right;">${summary.views}</td>
              <td style="text-align:right;">${summary.users}</td>
              <td style="text-align:right;">${summary.sessions}</td>
              <td style="text-align:right;">${summary.comments}</td>
              <td style="text-align:center;">${formatSec(summary.avgTime)}</td>
              <td></td>
            </tr>
          </tbody>
        </table>
      </body>
      </html>`;
  };

  const handleExportExcel = () => {
    if (items.length === 0) {
      toast.warning('Không có dữ liệu để xuất Excel.');
      return;
    }
    const html = buildReportHtml();
    const blob = new Blob(['\uFEFF' + html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${getReportFileName()}.xls`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPdf = () => {
    if (items.length === 0) {
      toast.warning('Không có dữ liệu để xuất PDF.');
      return;
    }
    const win = window.open('', '_blank', 'width=1100,height=750');
    if (!win) {
      toast.warning('Trình duyệt đang chặn cửa sổ in PDF.');
      return;
    }
    win.document.open();
    win.document.write(buildReportHtml());
    win.document.close();
    win.focus();
    setTimeout(() => {
      win.print();
    }, 250);
  };

  const filterFields: ListSearchField[] = [
    {
      name: 'keyword',
      label: 'Từ khóa',
      type: 'text',
      placeholder: 'Tìm kiếm theo tiêu đề bài viết...',
    },
    {
      name: 'categoryId',
      label: 'Danh mục',
      type: 'select',
      options: CATEGORY_OPTIONS,
    },
    {
      name: 'sortBy',
      label: 'Sắp xếp theo',
      type: 'select',
      options: SORT_BY_OPTIONS,
    },
    {
      name: 'sortDirection',
      label: 'Thứ tự',
      type: 'select',
      options: SORT_DIRECTION_OPTIONS,
    },
    {
      name: 'fromDate',
      label: 'Từ ngày',
      type: 'date',
      max: draftFilters.toDate || undefined,
    },
    {
      name: 'toDate',
      label: 'Đến ngày',
      type: 'date',
      min: draftFilters.fromDate || undefined,
    },
  ];

  const columns: ListDataGridColumn<PostAnalyticsReportItem>[] = [
    {
      key: 'index',
      header: 'STT',
      align: 'center',
      className: 'w-14',
      render: (_item, index) => (
        <span className="font-medium text-text-secondary">{index + 1}</span>
      ),
    },
    {
      key: 'title',
      header: 'Bài viết',
      align: 'left',
      className: 'min-w-[240px]',
      render: (item) => (
        <div className="min-w-0">
          <div className="truncate font-medium text-text" title={item.title}>
            {item.title}
          </div>
          <div className="mt-0.5 truncate text-xs text-text-muted" title={`/${item.slug}`}>
            /{item.slug}
          </div>
        </div>
      ),
    },
    {
      key: 'publishedAt',
      header: 'Ngày xuất bản',
      align: 'center',
      className: 'w-32',
      nowrap: true,
      render: (item) => (
        <span className="tabular-nums text-text-secondary">
          {item.publishedAt ? item.publishedAt.slice(0, 10) : '—'}
        </span>
      ),
    },
    {
      key: 'pageViews',
      header: 'Lượt xem',
      align: 'right',
      className: 'w-28',
      nowrap: true,
      render: (item) => (
        <span className="font-medium tabular-nums text-text">
          {item.pageViews.toLocaleString('vi-VN')}
        </span>
      ),
    },
    {
      key: 'totalUsers',
      header: 'Người dùng',
      align: 'right',
      className: 'w-28',
      nowrap: true,
      render: (item) => (
        <span className="tabular-nums text-text-secondary">
          {item.totalUsers.toLocaleString('vi-VN')}
        </span>
      ),
    },
    {
      key: 'sessions',
      header: 'Phiên',
      align: 'right',
      className: 'w-24',
      nowrap: true,
      render: (item) => (
        <span className="tabular-nums text-text-secondary">
          {item.sessions.toLocaleString('vi-VN')}
        </span>
      ),
    },
    {
      key: 'commentCount',
      header: 'Bình luận',
      align: 'right',
      className: 'w-24',
      nowrap: true,
      render: (item) => (
        <span className="tabular-nums text-text-secondary">
          {(item.commentCount ?? 0).toLocaleString('vi-VN')}
        </span>
      ),
    },
    {
      key: 'averageEngagementTime',
      header: 'TG đọc TB',
      align: 'center',
      className: 'w-28',
      nowrap: true,
      render: (item) => (
        <span className="tabular-nums text-text-secondary">
          {formatSec(item.averageEngagementTime)}
        </span>
      ),
    },
    {
      key: 'engagementRate',
      header: 'Tương tác',
      align: 'right',
      className: 'w-28',
      nowrap: true,
      render: (item) => (
        <span className="tabular-nums text-text-secondary">{item.engagementRate}%</span>
      ),
    },
  ];

  const extraActions: ListExtraAction[] = [
    {
      key: 'open-post',
      label: 'Mở bài viết',
      icon: ExternalLink,
      disabled: selectedItems.length !== 1,
      disabledReason: 'Vui lòng chọn đúng 1 bài viết để mở.',
      onClick: () => {
        const target = selectedItems[0];
        if (target) {
          window.open(`/vi/bai-viet/${target.slug}`, '_blank', 'noopener,noreferrer');
        }
      },
      style: LIST_BUTTON_STYLES.info,
    },
    {
      key: 'refresh',
      label: 'Làm mới',
      icon: RefreshCw,
      onClick: () => void fetchReport(),
      variant: 'outline',
    },
  ];

  const totalPages = Math.max(1, data?.totalPages ?? 1);

  return (
    <ListPage>
      <div className="flex w-full justify-end">
        <ListActionBar
          selectedCount={validSelectedIds.length}
          busy={loading}
          canView={selectedItems.length === 1}
          onView={() => {
            const target = selectedItems[0];
            if (target) onSelectPost(target.postId, target.title);
          }}
          exportHandlers={{
            excel: handleExportExcel,
            pdf: handleExportPdf,
          }}
          extraActions={extraActions}
        />
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-error-light bg-error-light px-4 py-3 text-sm text-error"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void fetchReport()}
            className="shrink-0 font-semibold underline transition-opacity hover:opacity-80"
          >
            Tải lại
          </button>
        </div>
      )}

      <ListSearchFilters
        fields={filterFields}
        values={draftFilters as unknown as Record<string, string>}
        onChange={handleUpdateFilter}
        onSearch={handleSearch}
        onReset={handleReset}
        collapsed={searchCollapsed}
        onToggleCollapsed={() => setSearchCollapsed((prev) => !prev)}
        compactFieldName="keyword"
        compactPlaceholder="Tìm kiếm theo tiêu đề bài viết..."
      />

      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 rounded-lg border border-border bg-surface px-4 py-2.5 text-xs text-text-muted">
        <span>
          Tổng bài viết:{' '}
          <strong className="font-semibold tabular-nums text-text">
            {(data?.totalElements ?? 0).toLocaleString('vi-VN')}
          </strong>
        </span>
        <span>
          Lượt xem (trang):{' '}
          <strong className="font-semibold tabular-nums text-text">
            {summary.views.toLocaleString('vi-VN')}
          </strong>
        </span>
        <span>
          Người dùng (trang):{' '}
          <strong className="font-semibold tabular-nums text-text">
            {summary.users.toLocaleString('vi-VN')}
          </strong>
        </span>
        <span>
          Phiên (trang):{' '}
          <strong className="font-semibold tabular-nums text-text">
            {summary.sessions.toLocaleString('vi-VN')}
          </strong>
        </span>
        <span>
          TG đọc TB:{' '}
          <strong className="font-semibold tabular-nums text-text">
            {formatSec(summary.avgTime)}
          </strong>
        </span>
      </div>

      <ListDataGrid
        rows={items}
        columns={columns}
        rowKey={(item) => item.postId}
        loading={loading}
        emptyText="Không có bài viết nào phù hợp với bộ lọc."
        startIndex={(page - 1) * pageSize}
        selectedRowKeys={validSelectedIds}
        minWidth="1120px"
        onToggleRow={(rowId) => {
          const id = Number(rowId);
          setSelectedIds((current) => {
            const active = current.filter((item) => visibleIds.has(item));
            return active.includes(id) ? active.filter((item) => item !== id) : [...active, id];
          });
        }}
        onTogglePage={(checked) => {
          setSelectedIds(checked ? items.map((item) => item.postId) : []);
        }}
      />

      <ListPagination
        totalItems={data?.totalElements ?? 0}
        page={page}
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
    </ListPage>
  );
}
