'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle,
  Clock,
  CornerUpLeft,
  Eye,
  FileText,
  Loader2,
  Reply,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { ConfirmDialog, useToast } from '@/components/ui';
import { FormDetailService } from '@/services/contact.service';
import type { JobApplication } from '@/types/contact.type';
import dynamic from 'next/dynamic';

const PdfViewer = dynamic(() => import('./PdfViewer'), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60">
      <div className="rounded-lg bg-white p-4">Đang tải trình xem PDF...</div>
    </div>
  ),
});

const statusConfig: Record<string, { label: string; className: string; icon: typeof AlertCircle }> =
  {
    new: {
      label: 'Mới',
      className: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
      icon: AlertCircle,
    },
    read: {
      label: 'Đã xem',
      className: 'bg-slate-900 text-white',
      icon: Eye,
    },
    replied: {
      label: 'Đã phản hồi',
      className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
      icon: CheckCircle,
    },
  };

function getStatus(application: JobApplication) {
  return application.status?.toLowerCase() || 'new';
}

function formatDate(value?: string) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function isPdfCv(fileName?: string | null, fileUrl?: string | null) {
  if (fileName) return /\.pdf$/i.test(fileName);
  if (!fileUrl) return false;
  try {
    return /\.pdf$/i.test(new URL(fileUrl).pathname);
  } catch {
    return /\.pdf(?:$|[?#])/i.test(fileUrl);
  }
}

function getCvEndpoint(applicationId: number, download = false) {
  return `/api/v1/job-applications/${applicationId}/cv${download ? '?download=true' : ''}`;
}

export default function JobApplications() {
  const toast = useToast();
  const [items, setItems] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [fromDateInput, setFromDateInput] = useState('');
  const [toDateInput, setToDateInput] = useState('');
  const [appliedFromDate, setAppliedFromDate] = useState('');
  const [appliedToDate, setAppliedToDate] = useState('');
  const [dateError, setDateError] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [pageInput, setPageInput] = useState('1');
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [view, setView] = useState<JobApplication | null>(null);
  const [deleteItem, setDeleteItem] = useState<JobApplication | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [previewCv, setPreviewCv] = useState<{ url: string; name: string } | null>(null);

  useEffect(() => {
    const url = previewCv?.url;
    return () => {
      if (url?.startsWith('blob:')) URL.revokeObjectURL(url);
    };
  }, [previewCv]);

  const fetchCvBlob = async (applicationId: number, download: boolean) => {
    const response = await fetch(getCvEndpoint(applicationId, download), {
      credentials: 'same-origin',
    });
    const contentType = response.headers.get('content-type')?.toLowerCase() ?? '';
    if (!response.ok || !contentType.includes('application/pdf')) {
      throw new Error('Chỉ hỗ trợ xem và tải xuống CV định dạng PDF.');
    }

    const data = await response.arrayBuffer();
    const bytes = new Uint8Array(data);
    const signature = [0x25, 0x50, 0x44, 0x46, 0x2d];
    const searchLimit = Math.min(bytes.length, 1024);
    let hasPdfHeader = false;
    for (let offset = 0; offset <= searchLimit - signature.length; offset++) {
      if (signature.every((byte, index) => bytes[offset + index] === byte)) {
        hasPdfHeader = true;
        break;
      }
    }
    if (!hasPdfHeader) {
      throw new Error('Chỉ hỗ trợ xem và tải xuống CV định dạng PDF.');
    }
    return new Blob([data], { type: 'application/pdf' });
  };

  const openCvPreview = async (application: JobApplication) => {
    if (!isPdfCv(application.cvFileName, application.cvUrl)) {
      toast.error('Chỉ hỗ trợ xem và tải xuống CV định dạng PDF.');
      return;
    }
    try {
      const file = await fetchCvBlob(application.applicationId, false);
      setPreviewCv({
        url: URL.createObjectURL(file),
        name: application.cvFileName || 'CV ứng viên.pdf',
      });
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Không thể xem CV.');
    }
  };

  const downloadCv = async (application: JobApplication) => {
    if (!isPdfCv(application.cvFileName, application.cvUrl)) {
      toast.error('Chỉ hỗ trợ xem và tải xuống CV định dạng PDF.');
      return;
    }
    try {
      const file = await fetchCvBlob(application.applicationId, true);
      const url = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = url;
      link.download = application.cvFileName || 'CV ứng viên.pdf';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Không thể tải CV.');
    }
  };

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await FormDetailService.getJobApplications({
        page,
        size: pageSize,
        search: appliedSearch,
        status: statusFilter,
        fromDate: appliedFromDate,
        toDate: appliedToDate,
      });
      const data = response.data;
      setItems(data?.result ?? []);
      setTotal(data?.meta?.total ?? 0);
      setTotalPages(Math.max(1, data?.meta?.pages ?? 1));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Không thể tải danh sách đơn ứng tuyển.';
      setError(message);
      setItems([]);
      setTotal(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, appliedSearch, statusFilter, appliedFromDate, appliedToDate]);

  useEffect(() => {
    void fetchItems();
  }, [fetchItems]);

  useEffect(() => {
    setPageInput(String(page));
  }, [page]);

  const applyFilters = () => {
    if (fromDateInput && toDateInput && fromDateInput > toDateInput) {
      setDateError('Từ ngày phải nhỏ hơn hoặc bằng Đến ngày.');
      return;
    }
    setDateError('');
    setAppliedSearch(searchInput.trim());
    setAppliedFromDate(fromDateInput);
    setAppliedToDate(toDateInput);
    setPage(1);
    setPageInput('1');
  };

  const clearFilters = () => {
    setSearchInput('');
    setAppliedSearch('');
    setFromDateInput('');
    setToDateInput('');
    setAppliedFromDate('');
    setAppliedToDate('');
    setDateError('');
    setStatusFilter('ALL');
    setPage(1);
    setPageInput('1');
  };

  const handleSearchSubmit = (event: FormEvent) => {
    event.preventDefault();
    applyFilters();
  };

  const handleStatusFilter = (status: string) => {
    setStatusFilter(status);
    setPage(1);
    setPageInput('1');
  };

  const handleGoToPage = () => {
    const requestedPage = Number(pageInput);
    if (!pageInput.trim() || !Number.isInteger(requestedPage)) {
      setPageInput(String(page));
      return;
    }
    setPage(Math.min(totalPages, Math.max(1, requestedPage)));
  };

  const openDetail = async (item: JobApplication) => {
    try {
      const response = await FormDetailService.getJobApplicationById(item.applicationId);
      setView(response.data ?? item);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Không thể tải chi tiết đơn ứng tuyển.');
    }
  };

  const updateReplyStatus = async (application: JobApplication) => {
    const nextStatus = getStatus(application) === 'replied' ? 'read' : 'replied';
    setActionLoading(true);
    try {
      const response = await FormDetailService.updateJobApplicationStatus(
        application.applicationId,
        nextStatus,
        nextStatus === 'replied' ? 'Đã phản hồi đơn ứng tuyển' : undefined
      );
      if (view?.applicationId === application.applicationId && response.data)
        setView(response.data);
      toast.success(
        nextStatus === 'replied' ? 'Đã cập nhật thành Đã phản hồi.' : 'Đã chuyển về Đã xem.'
      );
      await fetchItems();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Không thể cập nhật trạng thái.');
    } finally {
      setActionLoading(false);
    }
  };

  const remove = async () => {
    if (!deleteItem) return;
    setActionLoading(true);
    try {
      await FormDetailService.deleteJobApplication(deleteItem.applicationId);
      setDeleteItem(null);
      toast.success('Đã xóa đơn ứng tuyển.');
      await fetchItems();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Không thể xóa đơn ứng tuyển.');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div
      className="min-h-full space-y-5 p-6"
      style={{ background: 'var(--background)', color: 'var(--text)' }}
    >
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-xl font-bold" style={{ color: 'var(--text)' }}>
            Danh sách đơn ứng tuyển
          </h1>
          <p className="mt-0.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
            {items.filter((item) => getStatus(item) === 'new').length} đơn ứng tuyển mới chờ xử lý
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSearchSubmit}
        className="flex flex-wrap items-center gap-2.5 rounded-xl border p-3"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="relative min-w-[220px] flex-1">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2"
            style={{ color: 'var(--text-muted)' }}
          />
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Tìm theo tên, email..."
            className="w-full rounded-lg border py-2 pl-9 pr-3 text-sm"
            style={{
              background: 'var(--surface)',
              color: 'var(--text)',
              borderColor: 'var(--border)',
            }}
          />
        </div>
        <label
          className="flex items-center gap-2 text-xs"
          style={{ color: 'var(--text-secondary)' }}
        >
          Từ ngày
          <input
            type="date"
            value={fromDateInput}
            max={toDateInput || undefined}
            onChange={(event) => {
              setFromDateInput(event.target.value);
              setDateError('');
            }}
            className="rounded-lg border px-2 py-2 text-sm"
            style={{
              background: 'var(--surface)',
              color: 'var(--text)',
              borderColor: 'var(--border)',
            }}
          />
        </label>
        <label
          className="flex items-center gap-2 text-xs"
          style={{ color: 'var(--text-secondary)' }}
        >
          Đến ngày
          <input
            type="date"
            value={toDateInput}
            min={fromDateInput || undefined}
            onChange={(event) => {
              setToDateInput(event.target.value);
              setDateError('');
            }}
            className="rounded-lg border px-2 py-2 text-sm"
            style={{
              background: 'var(--surface)',
              color: 'var(--text)',
              borderColor: 'var(--border)',
            }}
          />
        </label>
        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold"
          style={{ background: 'var(--primary)', color: 'var(--primary-foreground)' }}
        >
          <Search size={15} /> Tìm kiếm
        </button>
        {(searchInput.trim() ||
          fromDateInput ||
          toDateInput ||
          appliedSearch ||
          appliedFromDate ||
          appliedToDate) && (
          <button
            type="button"
            onClick={clearFilters}
            className="rounded-lg border px-3 py-2 text-xs font-medium"
            style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
          >
            Xóa lọc
          </button>
        )}
        {dateError && (
          <p className="basis-full text-xs text-red-600" role="alert">
            {dateError}
          </p>
        )}
        <div className="flex flex-wrap gap-1">
          {[
            { value: 'ALL', label: 'Tất cả' },
            { value: 'new', label: 'Mới' },
            { value: 'read', label: 'Đã xem' },
            { value: 'replied', label: 'Đã phản hồi' },
          ].map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => handleStatusFilter(item.value)}
              className="rounded-lg px-3 py-2 text-xs font-medium transition-colors"
              style={
                statusFilter === item.value
                  ? { background: 'var(--primary)', color: 'var(--primary-foreground)' }
                  : { color: 'var(--text-secondary)' }
              }
            >
              {item.label}
            </button>
          ))}
        </div>
      </form>

      <div
        className="overflow-hidden rounded-xl border"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr
                className="border-b"
                style={{ background: 'var(--surface-secondary)', borderColor: 'var(--border)' }}
              >
                <th
                  className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Ứng viên
                </th>
                <th
                  className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Mã đơn / Vị trí
                </th>
                <th
                  className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Trạng thái
                </th>
                <th
                  className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Thời gian
                </th>
                <th
                  className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Hành động
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-14">
                    <div
                      className="flex flex-col items-center justify-center gap-3"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <Loader2 size={24} className="animate-spin" />
                      <span className="text-sm">Đang tải danh sách đơn ứng tuyển...</span>
                    </div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-sm text-red-600">
                    {error}
                  </td>
                </tr>
              ) : items.length ? (
                items.map((item) => {
                  const config = statusConfig[getStatus(item)] ?? statusConfig.new;
                  const StatusIcon = config.icon;
                  return (
                    <tr
                      key={item.applicationId}
                      className="border-t transition-colors"
                      style={{ borderColor: 'var(--border)' }}
                    >
                      <td className="px-5 py-3.5">
                        <div className="font-medium" style={{ color: 'var(--text)' }}>
                          {item.fullName || 'Không có tên'}
                        </div>
                        <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          {item.email || '—'} · {item.phoneNumber || '—'}
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <div
                          className="max-w-xs truncate font-medium"
                          style={{ color: 'var(--text-secondary)' }}
                          title={item.applicationCode}
                        >
                          {item.applicationCode || '—'}
                        </div>
                        <div
                          className="mt-1 max-w-xs truncate text-xs"
                          style={{ color: 'var(--text-muted)' }}
                          title={item.position}
                        >
                          {item.position || '—'}
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${config.className}`}
                        >
                          <StatusIcon size={12} />
                          {config.label}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div
                          className="flex items-center gap-1.5 whitespace-nowrap text-xs"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          <Clock size={11} />
                          {formatDate(item.createdAt)}
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          {item.cvUrl && (
                            <button
                              type="button"
                              disabled={!isPdfCv(item.cvFileName, item.cvUrl)}
                              onClick={() => {
                                void openCvPreview(item);
                              }}
                              className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors"
                              style={{
                                background: isPdfCv(item.cvFileName, item.cvUrl)
                                  ? 'var(--success-light)'
                                  : 'var(--surface-secondary)',
                                color: isPdfCv(item.cvFileName, item.cvUrl)
                                  ? 'var(--success)'
                                  : 'var(--text-muted)',
                              }}
                              title={
                                isPdfCv(item.cvFileName, item.cvUrl)
                                  ? 'Xem CV PDF'
                                  : 'Chỉ hỗ trợ xem và tải xuống CV định dạng PDF.'
                              }
                            >
                              <FileText size={14} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void openDetail(item)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors"
                            style={{ background: 'var(--info-light)', color: 'var(--primary)' }}
                            title="Xem chi tiết"
                          >
                            <Eye size={14} />
                          </button>
                          <button
                            type="button"
                            disabled={actionLoading}
                            onClick={() => void updateReplyStatus(item)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors disabled:opacity-50"
                            style={{ background: 'var(--success-light)', color: 'var(--success)' }}
                            title={getStatus(item) === 'replied' ? 'Đã phản hồi' : 'Phản hồi'}
                          >
                            <CornerUpLeft size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteItem(item)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors"
                            style={{ background: 'var(--error-light)', color: 'var(--error)' }}
                            title="Xóa"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-12 text-center text-sm"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Không có đơn ứng tuyển nào.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div
          className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3"
          style={{ borderColor: 'var(--border-light)' }}
        >
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Trang {page} / {totalPages} · {total} hồ sơ
            </span>
            <label
              className="flex items-center gap-2 text-xs"
              style={{ color: 'var(--text-secondary)' }}
            >
              Hiển thị
              <select
                value={pageSize}
                onChange={(event) => {
                  setPageSize(Number(event.target.value));
                  setPage(1);
                  setPageInput('1');
                }}
                className="rounded-lg border px-2 py-1.5 text-sm"
                style={{
                  background: 'var(--surface)',
                  color: 'var(--text)',
                  borderColor: 'var(--border)',
                }}
              >
                {[10, 20, 50, 100, 300, 500].map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
              / trang
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
              className="rounded-lg border px-3 py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-40"
              style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
            >
              Trước
            </button>
            <form
              className="flex items-center gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                handleGoToPage();
              }}
            >
              <label htmlFor="application-page-number" className="text-xs">
                Trang
              </label>
              <input
                id="application-page-number"
                type="number"
                min={1}
                max={totalPages}
                value={pageInput}
                onChange={(event) => setPageInput(event.target.value)}
                onBlur={() => {
                  const requested = Number(pageInput);
                  if (!pageInput.trim() || !Number.isInteger(requested)) setPageInput(String(page));
                  else setPageInput(String(Math.min(totalPages, Math.max(1, requested))));
                }}
                className="w-16 rounded-lg border px-2 py-1.5 text-sm"
                style={{
                  background: 'var(--surface)',
                  color: 'var(--text)',
                  borderColor: 'var(--border)',
                }}
              />
              <span className="text-xs">/ {totalPages}</span>
              <button
                type="submit"
                className="rounded-lg border px-3 py-1.5 text-xs"
                style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
              >
                Đi
              </button>
            </form>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
              className="rounded-lg border px-3 py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-40"
              style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
            >
              Sau
            </button>
          </div>
        </div>
      </div>

      {view && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onMouseDown={() => setView(null)}
        >
          <div
            className="w-full max-w-2xl overflow-hidden rounded-2xl border shadow-2xl"
            style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div
              className="flex items-center justify-between border-b px-6 py-4"
              style={{ borderColor: 'var(--border)' }}
            >
              <div>
                <h3 className="font-bold">Chi tiết đơn ứng tuyển</h3>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {view.applicationCode}
                </p>
              </div>
              <button type="button" onClick={() => setView(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="max-h-[85vh] space-y-4 overflow-y-auto p-6">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {[
                  ['Họ và tên', view.fullName || '—'],
                  ['Email', view.email || '—'],
                  ['Số điện thoại', view.phoneNumber || '—'],
                  ['Vị trí ứng tuyển', view.position || '—'],
                  ['Portfolio / LinkedIn / GitHub', view.portfolioUrl || '—'],
                  ['Mức lương mong muốn', view.expectedSalary || '—'],
                  ['Mã đơn ứng tuyển', view.applicationCode || '—'],
                  ['Thời gian gửi', formatDate(view.createdAt)],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="rounded-xl border p-3"
                    style={{ borderColor: 'var(--border)', background: 'var(--surface-secondary)' }}
                  >
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {label}
                    </div>
                    <div className="mt-1 break-words text-sm">
                      {label === 'Portfolio / LinkedIn / GitHub' && view.portfolioUrl ? (
                        <a
                          href={view.portfolioUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: 'var(--primary)' }}
                        >
                          {view.portfolioUrl}
                        </a>
                      ) : (
                        value
                      )}
                    </div>
                  </div>
                ))}
                <div
                  className="rounded-xl border p-3"
                  style={{ borderColor: 'var(--border)', background: 'var(--surface-secondary)' }}
                >
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Trạng thái
                  </div>
                  <div className="mt-1 text-sm">
                    {statusConfig[getStatus(view)]?.label ?? getStatus(view)}
                  </div>
                </div>
              </div>
              <div>
                <div className="mb-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                  CV ứng viên
                </div>
                {view.cvUrl ? (
                  <div
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed p-4"
                    style={{ borderColor: 'var(--border)', background: 'var(--surface-secondary)' }}
                  >
                    <div className="flex items-center gap-2">
                      <FileText size={20} style={{ color: 'var(--primary)' }} />
                      <span className="text-sm">{view.cvFileName || 'CV ứng viên'}</span>
                    </div>
                    {isPdfCv(view.cvFileName, view.cvUrl) ? (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            void openCvPreview(view);
                          }}
                          className="rounded-lg px-3 py-2 text-xs font-semibold"
                          style={{
                            background: 'var(--primary)',
                            color: 'var(--primary-foreground)',
                          }}
                        >
                          Xem CV
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            void downloadCv(view);
                          }}
                          className="rounded-lg border px-3 py-2 text-xs font-semibold"
                          style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
                        >
                          Tải xuống
                        </button>
                      </div>
                    ) : (
                      <p className="basis-full text-xs text-red-600" role="alert">
                        Chỉ hỗ trợ xem và tải xuống CV định dạng PDF.
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="text-sm" style={{ color: 'var(--text-muted)' }}>
                    Chưa có file CV
                  </div>
                )}
              </div>
              <div>
                <div className="mb-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                  Giới thiệu ngắn / Ghi chú
                </div>
                <div
                  className="whitespace-pre-wrap rounded-xl border p-3 text-sm"
                  style={{ borderColor: 'var(--border)', background: 'var(--surface-secondary)' }}
                >
                  {view.note || '—'}
                </div>
              </div>
              {view.consentAccepted && (
                <div className="text-sm" style={{ color: 'var(--success)' }}>
                  ✓ Đã đồng ý xử lý thông tin cá nhân phục vụ tuyển dụng
                </div>
              )}
              {view.replyMessage && (
                <div>
                  <div className="mb-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                    Nội dung đã phản hồi
                  </div>
                  <div
                    className="whitespace-pre-wrap rounded-xl border p-3 text-sm"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    {view.replyMessage}
                  </div>
                </div>
              )}
            </div>
            <div
              className="flex justify-end gap-2 border-t px-6 py-4"
              style={{ borderColor: 'var(--border)' }}
            >
              <button
                type="button"
                onClick={() => setView(null)}
                className="rounded-xl border px-4 py-2 text-sm"
                style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => void updateReplyStatus(view)}
                className="flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-50"
                style={{
                  background:
                    getStatus(view) === 'replied' ? 'var(--surface-secondary)' : 'var(--success)',
                  color:
                    getStatus(view) === 'replied'
                      ? 'var(--text-secondary)'
                      : 'var(--primary-foreground)',
                }}
              >
                <Reply size={14} />
                {getStatus(view) === 'replied' ? 'Chưa phản hồi' : 'Đã phản hồi'}
              </button>
            </div>
          </div>
        </div>
      )}
      {previewCv && (
        <PdfViewer
          fileUrl={previewCv.url}
          fileName={previewCv.name}
          onClose={() => setPreviewCv(null)}
        />
      )}
      <ConfirmDialog
        open={deleteItem !== null}
        title="Xóa đơn ứng tuyển"
        message={deleteItem ? `Xóa đơn của ${deleteItem.fullName}?` : ''}
        confirmText={actionLoading ? 'Đang xóa...' : 'Xóa'}
        cancelText="Hủy"
        danger
        loading={actionLoading}
        onClose={() => setDeleteItem(null)}
        onConfirm={remove}
      />
    </div>
  );
}
