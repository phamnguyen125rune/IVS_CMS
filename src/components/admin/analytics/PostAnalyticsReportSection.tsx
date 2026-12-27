'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { LIST_PAGE_SIZE_OPTIONS } from '@/components/admin/list-management';
import {
  ArrowUpDown,
  ChevronDown,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Search,
} from 'lucide-react';

import type { PostAnalyticsReportItem, PostAnalyticsReportResponse } from '@/types/analytics.type';

interface PostAnalyticsReportSectionProps {
  onSelectPost: (postId: number, title: string) => void;
}

function formatSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function PostAnalyticsReportSection({
  onSelectPost,
}: PostAnalyticsReportSectionProps) {
  const [data, setData] = useState<PostAnalyticsReportResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [keyword, setKeyword] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortBy, setSortBy] = useState<string>('pageViews');
  const [sortDirection, setSortDirection] = useState<'ASC' | 'DESC'>('DESC');
  const [exportOpen, setExportOpen] = useState(false);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        page: String(page),
        size: String(pageSize),
        sortBy,
        sortDirection,
      });
      if (keyword.trim()) params.set('keyword', keyword.trim());
      if (categoryId) params.set('categoryId', categoryId);
      if (fromDate) params.set('fromDate', fromDate);
      if (toDate) params.set('toDate', toDate);

      const res = await fetch(`/api/v1/admin/analytics/posts?${params.toString()}`, {
        cache: 'no-store',
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.message || 'Không thể tải báo cáo bài viết');
      }
      setData(await res.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không thể tải báo cáo bài viết');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, keyword, categoryId, fromDate, toDate, sortBy, sortDirection]);

  useEffect(() => {
    void fetchReport();
  }, [fetchReport]);

  const toggleSort = (field: string) => {
    if (sortBy === field) {
      setSortDirection((d) => (d === 'DESC' ? 'ASC' : 'DESC'));
    } else {
      setSortBy(field);
      setSortDirection('DESC');
    }
    setPage(1);
  };

  const handleReset = () => {
    setKeyword('');
    setCategoryId('');
    setFromDate('');
    setToDate('');
    setPageSize(10);
    setSortBy('pageViews');
    setSortDirection('DESC');
    setPage(1);
  };

  const items: PostAnalyticsReportItem[] = data?.items || [];

  const summary = useMemo(() => {
    const views = items.reduce((s, i) => s + i.pageViews, 0);
    const users = items.reduce((s, i) => s + i.totalUsers, 0);
    const sessions = items.reduce((s, i) => s + i.sessions, 0);
    const avgTime =
      items.length > 0
        ? Math.round(items.reduce((s, i) => s + i.averageEngagementTime, 0) / items.length)
        : 0;
    return { views, users, sessions, avgTime };
  }, [items]);

  const getReportFileName = () => {
    const today = new Date().toISOString().slice(0, 10);
    return `bao-cao-thong-ke-bai-viet-${today}`;
  };

  const buildReportHtml = () => {
    const nowStr = new Date().toLocaleString('vi-VN');
    const fileName = getReportFileName();
    const dateRangeStr =
      fromDate || toDate ? `${fromDate || '...'} đến ${toDate || '...'}` : '30 ngày gần nhất';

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
        <div style="font-size:12px;margin-bottom:10px;">Khoảng thời gian: ${dateRangeStr} | Từ khóa: ${keyword || 'Tất cả'} | Tổng bài viết: ${data?.totalElements ?? items.length}</div>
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
              <td style="text-align:right;">${items.reduce((s, i) => s + (i.commentCount ?? 0), 0)}</td>
              <td style="text-align:center;">${formatSec(summary.avgTime)}</td>
              <td></td>
            </tr>
          </tbody>
        </table>
      </body>
      </html>`;
  };

  const handleExportExcel = () => {
    if (items.length === 0) return;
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
    if (items.length === 0) return;
    const win = window.open('', '_blank', 'width=1100,height=750');
    if (!win) return;
    win.document.open();
    win.document.write(buildReportHtml());
    win.document.close();
    win.focus();
    setTimeout(() => {
      win.print();
    }, 250);
  };

  return (
    <div
      className="flex flex-col overflow-hidden rounded-xl border"
      style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
    >
      {/* 1. Header & Actions */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4"
        style={{ borderColor: 'var(--border)' }}
      >
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-text-muted">
          <span>
            Tổng bài viết:{' '}
            <strong className="text-sm font-semibold tabular-nums text-text">
              {data?.totalElements ?? 0}
            </strong>
          </span>
          <span>
            Lượt xem:{' '}
            <strong className="text-sm font-semibold tabular-nums text-text">
              {summary.views.toLocaleString()}
            </strong>
          </span>
          <span>
            Người dùng:{' '}
            <strong className="text-sm font-semibold tabular-nums text-text">
              {summary.users.toLocaleString()}
            </strong>
          </span>
          <span>
            TG đọc TB:{' '}
            <strong className="text-sm font-semibold tabular-nums text-text">
              {formatSec(summary.avgTime)}
            </strong>
          </span>
        </div>

        <div className="relative flex items-center gap-2">
          <button
            type="button"
            disabled={items.length === 0}
            onClick={() => setExportOpen((o) => !o)}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium text-text hover:bg-[var(--surface-secondary)] disabled:opacity-50"
            style={{ borderColor: 'var(--border)' }}
          >
            <Download size={13} />
            Xuất
            <ChevronDown size={13} />
          </button>
          {exportOpen && (
            <div className="absolute right-0 top-full z-20 mt-1 w-36 rounded-lg border border-border bg-surface py-1 shadow-lg">
              <button
                type="button"
                onClick={() => {
                  setExportOpen(false);
                  handleExportExcel();
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-text hover:bg-surface-secondary"
              >
                <FileSpreadsheet size={13} />
                Xuất Excel
              </button>
              <button
                type="button"
                onClick={() => {
                  setExportOpen(false);
                  handleExportPdf();
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-text hover:bg-surface-secondary"
              >
                <FileText size={13} />
                Xuất PDF
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 2. Filter Bar */}
      <div
        className="grid grid-cols-1 gap-2.5 border-b px-5 py-3 md:grid-cols-12"
        style={{ borderColor: 'var(--border)', background: 'var(--surface-secondary)' }}
      >
        <div className="relative md:col-span-4">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              setPage(1);
            }}
            placeholder="Tìm kiếm theo tiêu đề bài viết..."
            className="w-full rounded-lg border border-border bg-surface py-1.5 pl-9 pr-3 text-xs text-text outline-none focus:border-[var(--primary)]"
          />
        </div>

        <select
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-text outline-none md:col-span-4"
        >
          <option value="">Tất cả danh mục</option>
          <option value="1">Tuyển dụng</option>
          <option value="2">Phát triển phần mềm</option>
          <option value="3">Trí tuệ nhân tạo</option>
          <option value="7">Chuyển đổi số</option>
          <option value="8">Xu hướng công nghệ</option>
        </select>

        <input
          type="date"
          value={fromDate}
          onChange={(e) => {
            setFromDate(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-text outline-none md:col-span-2"
          title="Từ ngày"
        />

        <input
          type="date"
          value={toDate}
          onChange={(e) => {
            setToDate(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-text outline-none md:col-span-2"
          title="Đến ngày"
        />
      </div>

      {/* 3. Table */}
      <div className="overflow-x-auto">
        {error ? (
          <div className="m-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600">
            {error}
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead
              className="border-b text-text-muted"
              style={{ borderColor: 'var(--border)', background: 'var(--surface-secondary)' }}
            >
              <tr>
                <th className="px-4 py-2.5">STT</th>
                <th className="px-4 py-2.5">Bài viết</th>
                <th className="px-4 py-2.5">Ngày xuất bản</th>
                {[
                  { key: 'pageViews', label: 'Lượt xem' },
                  { key: 'totalUsers', label: 'Người dùng' },
                  { key: 'sessions', label: 'Phiên' },
                  { key: 'commentCount', label: 'Bình luận' },
                  { key: 'averageEngagementTime', label: 'TG đọc TB' },
                  { key: 'engagementRate', label: 'Tương tác' },
                ].map((col) => (
                  <th key={col.key} className="px-3 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key)}
                      className="inline-flex items-center gap-1 font-semibold hover:text-text"
                    >
                      {col.label}
                      <ArrowUpDown size={11} />
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading && items.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-text-muted">
                    Đang tải dữ liệu thống kê...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-text-muted">
                    Không có bài viết nào phù hợp với bộ lọc.
                  </td>
                </tr>
              ) : (
                items.map((item, idx) => (
                  <tr
                    key={item.postId}
                    onClick={() => onSelectPost(item.postId, item.title)}
                    className="cursor-pointer transition-colors hover:bg-[var(--surface-secondary)]/60"
                  >
                    <td className="px-4 py-3 tabular-nums text-text-muted">
                      {(page - 1) * pageSize + idx + 1}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <p className="font-medium text-text">{item.title}</p>
                        <a
                          href={`/vi/bai-viet/${item.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-text-muted hover:text-blue-600"
                          title="Mở bài viết"
                        >
                          <ExternalLink size={12} />
                        </a>
                      </div>
                      <p className="text-[11px] text-text-muted">/{item.slug}</p>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-text-muted">
                      {item.publishedAt ? item.publishedAt.slice(0, 10) : '—'}
                    </td>
                    <td className="px-3 py-3 text-right font-semibold tabular-nums text-text">
                      {item.pageViews.toLocaleString()}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums text-text">
                      {item.totalUsers.toLocaleString()}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums text-text">
                      {item.sessions.toLocaleString()}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums text-text">
                      {(item.commentCount ?? 0).toLocaleString()}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums text-text">
                      {formatSec(item.averageEngagementTime)}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums text-text">
                      {item.engagementRate}%
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* 4. Pagination Footer */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3 text-xs text-text-muted"
        style={{ borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-2">
          <span>Hiển thị</span>
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className="rounded-lg border border-border bg-surface px-2 py-1 text-xs text-text outline-none"
          >
            {LIST_PAGE_SIZE_OPTIONS.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
          <span>bài viết / trang · Tổng {data?.totalElements ?? 0} bài</span>
        </div>

        {(data?.totalPages ?? 0) > 1 && (
          <div className="flex items-center gap-2">
            <span>
              Trang {data?.page} / {data?.totalPages}
            </span>
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-border px-3 py-1 font-medium text-text disabled:opacity-40"
            >
              Trước
            </button>
            <button
              type="button"
              disabled={page >= (data?.totalPages ?? 1)}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-border px-3 py-1 font-medium text-text disabled:opacity-40"
            >
              Sau
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
