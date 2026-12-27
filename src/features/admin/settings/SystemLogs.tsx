'use client';

import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Check, CheckCircle2, Copy, RefreshCw, XCircle } from 'lucide-react';

import {
  ListActionBar,
  ListDataGrid,
  ListPage,
  ListPagination,
  ListSearchFilters,
  ListTabs,
  type ListDataGridColumn,
  type ListExtraAction,
  type ListSearchField,
} from '@/components/admin/list-management';
import { LIST_BUTTON_STYLES } from '@/components/admin/list-management/button-colors';
import { useAdminPageHeader } from '@/components/layout/admin/AdminPageHeaderContext';
import { Badge, Button, Modal, useToast, type BadgeVariant } from '@/components/ui';
import { auditLogService } from '@/services/audit-log.service';
import type {
  AuditLog,
  AuditLogFilterParams,
  AuditLogSearchResponse,
} from '@/types/audit-log.type';

type StatusTab = 'ALL' | '2XX' | '4XX' | '5XX' | 'ERRORS';

const STATUS_TABS: Array<{ key: StatusTab; label: string }> = [
  { key: 'ALL', label: 'Tất cả' },
  { key: '2XX', label: '2XX' },
  { key: '4XX', label: '4XX' },
  { key: '5XX', label: '5XX' },
  { key: 'ERRORS', label: 'Lỗi ≥ 400' },
];

const EMPTY_FILTERS = {
  keyword: '',
  preset: '7d',
  fromDate: '',
  fromTime: '',
  toDate: '',
  toTime: '',
};

function isValidTime24h(timeStr: string): boolean {
  const trimmed = timeStr.trim();
  if (!trimmed) return true;
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(trimmed);
}

function formatDate(isoString?: string) {
  if (!isoString) return '-';
  try {
    return new Date(isoString).toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return isoString;
  }
}

function formatPayload(val: unknown): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string') {
    try {
      return JSON.stringify(JSON.parse(val), null, 2);
    } catch {
      return val;
    }
  }
  return JSON.stringify(val, null, 2);
}

function getActionBadgeVariant(action: string): BadgeVariant {
  const act = (action || '').toUpperCase();
  if (
    act.includes('ERROR') ||
    act.includes('FAIL') ||
    act.includes('EXCEPTION') ||
    act.includes('DELETE') ||
    act.includes('REMOVE')
  ) {
    return 'error';
  }
  if (act.includes('CREATE') || act.includes('ADD')) return 'success';
  if (act.includes('UPDATE') || act.includes('EDIT')) return 'info';
  return 'primary';
}

function SystemLogStatusBadge({ code }: { code: number }) {
  if (code >= 200 && code < 300) {
    return (
      <Badge variant="success" className="gap-1">
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
        {code}
      </Badge>
    );
  }
  if (code >= 400 && code < 500) {
    return (
      <Badge variant="warning" className="gap-1">
        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
        {code}
      </Badge>
    );
  }
  if (code >= 500) {
    return (
      <Badge variant="error" className="gap-1">
        <XCircle className="h-3 w-3" aria-hidden="true" />
        {code}
      </Badge>
    );
  }
  return <Badge>{code}</Badge>;
}

function SystemLogsHeader() {
  useAdminPageHeader({
    title: 'Nhật ký hệ thống (Audit Logs)',
    description:
      'Theo dõi và truy vết toàn bộ thao tác, thay đổi dữ liệu của quản trị viên và hệ thống.',
  });
  return null;
}

interface SystemLogsProps {
  registerHeader?: boolean;
}

export default function SystemLogs({ registerHeader = true }: SystemLogsProps) {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [data, setData] = useState<AuditLogSearchResponse | null>(null);

  const [filterValues, setFilterValues] = useState<Record<string, string>>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<Record<string, string>>(EMPTY_FILTERS);
  const [statusTab, setStatusTab] = useState<StatusTab>('ALL');
  const [searchCollapsed, setSearchCollapsed] = useState(true);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [copiedOld, setCopiedOld] = useState(false);
  const [copiedNew, setCopiedNew] = useState(false);

  const buildFilterParams = useCallback(
    (includePagination: boolean): AuditLogFilterParams => {
      const preset = appliedFilters.preset || '7d';
      const fromYmd = appliedFilters.fromDate || '';
      const toYmd = appliedFilters.toDate || '';
      const fromTime = (appliedFilters.fromTime || '').trim();
      const toTime = (appliedFilters.toTime || '').trim();

      let fromParam: string | undefined;
      let toParam: string | undefined;
      let fromDateParam: string | undefined;
      let toDateParam: string | undefined;

      if (preset === 'custom') {
        if (fromYmd) {
          if (fromTime && isValidTime24h(fromTime) && fromTime !== '00:00') {
            fromParam = `${fromYmd}T${fromTime}:00`;
          } else {
            fromDateParam = fromYmd;
          }
        }
        if (toYmd) {
          if (toTime && isValidTime24h(toTime) && toTime !== '00:00' && toTime !== '23:59') {
            toParam = `${toYmd}T${toTime}:00`;
          } else {
            toDateParam = toYmd;
          }
        }
      }

      return {
        ...(includePagination ? { page, size: pageSize } : {}),
        preset: preset !== 'custom' ? preset : undefined,
        from: fromParam,
        to: toParam,
        fromDate: fromDateParam,
        toDate: toDateParam,
        keyword: (appliedFilters.keyword || '').trim() || undefined,
        statusGroup: statusTab !== 'ALL' ? statusTab : undefined,
      };
    },
    [appliedFilters, page, pageSize, statusTab]
  );

  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg(null);
      const res = await auditLogService.getAuditLogs(buildFilterParams(true));
      setData(res);
    } catch (error: unknown) {
      console.error('Lỗi khi tải nhật ký hệ thống:', error);
      const message = error instanceof Error ? error.message : 'Không thể tải nhật ký hệ thống.';
      setErrorMsg(message);
    } finally {
      setLoading(false);
    }
  }, [buildFilterParams]);

  useEffect(() => {
    void fetchLogs();
  }, [fetchLogs]);

  const summary = data?.summary;
  const meta = data?.meta;
  const items = data?.items || [];

  const visibleIds = new Set(items.map((item) => item.logId));
  const validSelectedIds = selectedIds.filter((id) => visibleIds.has(id));
  const selectedLogs = items.filter((item) => validSelectedIds.includes(item.logId));

  function clearSelection() {
    setSelectedIds([]);
  }

  function handleTabChange(nextTab: string) {
    clearSelection();
    setStatusTab(nextTab as StatusTab);
    setPage(1);
  }

  function handleUpdateFilter(name: string, value: string) {
    setFilterValues((current) => {
      const next = { ...current, [name]: value };
      if (
        (name === 'fromDate' || name === 'toDate' || name === 'fromTime' || name === 'toTime') &&
        value
      ) {
        next.preset = 'custom';
      }
      if (name === 'preset' && value !== 'custom') {
        next.fromDate = '';
        next.toDate = '';
        next.fromTime = '';
        next.toTime = '';
      }
      return next;
    });
  }

  function handleSearch() {
    const fromTime = (filterValues.fromTime || '').trim();
    const toTime = (filterValues.toTime || '').trim();
    if (!isValidTime24h(fromTime) || !isValidTime24h(toTime)) {
      toast.warning('Định dạng giờ không hợp lệ (HH:mm, ví dụ 09:30).');
      return;
    }
    if (
      filterValues.fromDate &&
      filterValues.toDate &&
      filterValues.fromDate > filterValues.toDate
    ) {
      toast.warning('Từ ngày phải nhỏ hơn hoặc bằng Đến ngày.');
      return;
    }
    clearSelection();
    setAppliedFilters({ ...filterValues });
    setPage(1);
  }

  function handleReset() {
    clearSelection();
    setFilterValues(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
    setStatusTab('ALL');
    setPage(1);
  }

  async function handleExport() {
    if (exporting || loading) {
      toast.warning('Đang xử lý dữ liệu. Vui lòng đợi.');
      return;
    }
    try {
      setExporting(true);
      await auditLogService.exportAuditLogs(buildFilterParams(false), 5000);
      toast.success('Đã xuất file nhật ký CSV.');
    } catch (error) {
      console.error('Lỗi khi xuất CSV:', error);
      toast.error('Không thể xuất file CSV. Vui lòng thử lại.');
    } finally {
      setExporting(false);
    }
  }

  function handleCopy(content: unknown, isOld: boolean) {
    const text = typeof content === 'string' ? content : JSON.stringify(content, null, 2);
    void navigator.clipboard.writeText(text);
    if (isOld) {
      setCopiedOld(true);
      window.setTimeout(() => setCopiedOld(false), 2000);
    } else {
      setCopiedNew(true);
      window.setTimeout(() => setCopiedNew(false), 2000);
    }
  }

  const columns: ListDataGridColumn<AuditLog>[] = [
    {
      key: 'index',
      header: 'STT',
      align: 'center',
      className: 'w-14',
      render: (_log, index) => <span className="font-medium text-text-secondary">{index + 1}</span>,
    },
    {
      key: 'logId',
      header: 'ID',
      align: 'center',
      className: 'w-28',
      nowrap: true,
      render: (log) => (
        <span className="font-mono text-xs tabular-nums text-text-muted">#{log.logId}</span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Thời gian',
      align: 'center',
      className: 'w-44',
      nowrap: true,
      render: (log) => (
        <span className="font-mono text-xs tabular-nums text-text-muted">
          {formatDate(log.createdAt)}
        </span>
      ),
    },
    {
      key: 'userId',
      header: 'Người thực hiện',
      align: 'center',
      className: 'w-32',
      nowrap: true,
      render: (log) =>
        log.userId ? (
          <span className="font-medium text-text">User #{log.userId}</span>
        ) : (
          <Badge size="sm">Unknown</Badge>
        ),
    },
    {
      key: 'entity',
      header: 'Thực thể / ID',
      align: 'left',
      className: 'w-44',
      render: (log) => (
        <div
          className="truncate"
          title={`${log.entityType}${log.entityId !== null ? ` #${log.entityId}` : ''}`}
        >
          <span className="font-mono text-xs font-semibold text-text">{log.entityType}</span>
          {log.entityId !== null && (
            <span className="ml-1 text-xs text-text-muted">#{log.entityId}</span>
          )}
        </div>
      ),
    },
    {
      key: 'action',
      header: 'Hành động',
      align: 'left',
      className: 'min-w-[260px]',
      render: (log) => (
        <Badge
          variant={getActionBadgeVariant(log.action)}
          className="max-w-full overflow-hidden"
          title={log.action}
        >
          <span className="block truncate">{log.action}</span>
        </Badge>
      ),
    },
    {
      key: 'statusCode',
      header: 'Mã HTTP',
      align: 'center',
      className: 'w-24',
      nowrap: true,
      render: (log) => <SystemLogStatusBadge code={log.statusCode} />,
    },
  ];

  const filterFields: ListSearchField[] = [
    {
      name: 'keyword',
      label: 'Từ khóa',
      type: 'text',
      placeholder: 'Tìm theo thao tác hoặc thực thể...',
    },
    {
      name: 'preset',
      label: 'Khoảng thời gian',
      type: 'select',
      options: [
        { value: '1h', label: '1 giờ qua' },
        { value: '24h', label: '24 giờ qua' },
        { value: '7d', label: '7 ngày qua' },
        { value: '30d', label: '30 ngày qua' },
        { value: 'custom', label: 'Tùy chỉnh' },
      ],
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
    {
      name: 'fromTime',
      label: 'Từ giờ (HH:mm)',
      type: 'text',
      placeholder: '00:00',
    },
    {
      name: 'toTime',
      label: 'Đến giờ (HH:mm)',
      type: 'text',
      placeholder: '23:59',
    },
  ];

  const extraActions: ListExtraAction[] = [
    {
      key: 'refresh',
      label: 'Làm mới',
      icon: RefreshCw,
      onClick: () => void fetchLogs(),
      variant: 'outline',
    },
  ];

  return (
    <ListPage>
      {registerHeader && <SystemLogsHeader />}
      <div className="flex w-full justify-end">
        <ListActionBar
          selectedCount={validSelectedIds.length}
          onView={() => setSelectedLog(selectedLogs[0])}
          onExport={() => void handleExport()}
          canView={selectedLogs.length === 1}
          extraActions={extraActions}
        />
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-error-light bg-error-light px-4 py-3 text-sm text-error"
        >
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => void fetchLogs()}
            className="shrink-0 font-semibold underline transition-opacity hover:opacity-80"
          >
            Tải lại
          </button>
        </div>
      )}

      <ListSearchFilters
        fields={filterFields}
        values={filterValues}
        tabs={
          <ListTabs
            label="Lọc theo mã trạng thái HTTP"
            activeTab={statusTab}
            onChange={handleTabChange}
            tabs={STATUS_TABS}
          />
        }
        onChange={handleUpdateFilter}
        onSearch={handleSearch}
        onReset={handleReset}
        collapsed={searchCollapsed}
        onToggleCollapsed={() => setSearchCollapsed((collapsed) => !collapsed)}
        compactFieldName="keyword"
        compactPlaceholder="Tìm theo thao tác hoặc thực thể..."
      />

      {summary && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-border bg-surface px-4 py-2.5 text-xs text-text-muted">
          <span>
            Tổng: <strong className="text-text">{summary.totalRecords.toLocaleString()}</strong>{' '}
            <span className="text-[11px]">({summary.executionTimeMs}ms)</span>
          </span>
          <span>
            2xx:{' '}
            <strong className="text-success">
              {summary.healthRatio.success2xx.toLocaleString()}
            </strong>
          </span>
          <span>
            4xx:{' '}
            <strong className="text-warning">
              {summary.healthRatio.clientError4xx.toLocaleString()}
            </strong>
          </span>
          <span>
            5xx:{' '}
            <strong className="text-error">
              {summary.healthRatio.serverError5xx.toLocaleString()}
            </strong>
          </span>
          <span>
            Tỷ lệ lỗi:{' '}
            <strong
              className={summary.healthRatio.errorRatePercent > 0 ? 'text-error' : 'text-success'}
            >
              {summary.healthRatio.errorRatePercent}%
            </strong>
          </span>
        </div>
      )}

      <ListDataGrid
        rows={items}
        columns={columns}
        rowKey={(log) => log.logId}
        loading={loading}
        emptyText="Không tìm thấy bản ghi nhật ký nào phù hợp."
        startIndex={(page - 1) * pageSize}
        selectedRowKeys={validSelectedIds}
        minWidth="1040px"
        onToggleRow={(logId) => {
          const id = Number(logId);
          setSelectedIds((current) => {
            const active = current.filter((item) => visibleIds.has(item));
            return active.includes(id) ? active.filter((item) => item !== id) : [...active, id];
          });
        }}
        onTogglePage={(checked) => setSelectedIds(checked ? items.map((item) => item.logId) : [])}
      />

      <ListPagination
        totalItems={meta?.total ?? items.length}
        page={page}
        pageSize={pageSize}
        totalPages={Math.max(1, meta?.pages ?? 1)}
        onPageSizeChange={(nextSize) => {
          clearSelection();
          setPageSize(nextSize);
          setPage(1);
        }}
        onPageChange={(nextPage) => {
          clearSelection();
          setPage(nextPage);
        }}
      />

      {selectedLog && (
        <Modal
          open
          onClose={() => setSelectedLog(null)}
          size="xl"
          title={
            <span className="inline-flex flex-wrap items-center gap-2">
              <span className="font-mono text-primary">Log #{selectedLog.logId}</span>
              <span className="text-sm font-semibold text-text">
                {selectedLog.action} {selectedLog.entityType} #{selectedLog.entityId}
              </span>
              <SystemLogStatusBadge code={selectedLog.statusCode} />
            </span>
          }
          description={`Thời gian ghi nhận: ${formatDate(selectedLog.createdAt)}`}
          footer={
            <Button
              type="button"
              size="compact"
              onClick={() => setSelectedLog(null)}
              style={LIST_BUTTON_STYLES.primary}
            >
              Đóng
            </Button>
          }
        >
          <div className="space-y-4">
            <div className="flex flex-wrap gap-x-6 gap-y-1 rounded-lg border border-border bg-surface-secondary px-4 py-2 text-xs text-text-secondary">
              <span>
                <strong>Device ID:</strong>{' '}
                <code className="font-mono">{selectedLog.deviceId || '—'}</code>
              </span>
              <span>
                <strong>IP:</strong>{' '}
                <code className="font-mono">{selectedLog.ipAddress || '—'}</code>
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="flex flex-col">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold text-error">Request</span>
                  {selectedLog.oldValue != null && (
                    <button
                      type="button"
                      onClick={() => handleCopy(selectedLog.oldValue, true)}
                      className="inline-flex items-center gap-1 text-[11px] text-text-muted hover:text-text"
                    >
                      {copiedOld ? (
                        <Check size={12} className="text-success" />
                      ) : (
                        <Copy size={12} />
                      )}
                      {copiedOld ? 'Đã sao chép' : 'Sao chép'}
                    </button>
                  )}
                </div>
                <div className="max-h-[350px] flex-1 overflow-auto rounded-xl bg-slate-900 p-3 font-mono text-[11px] text-emerald-400">
                  {selectedLog.oldValue != null ? (
                    <pre>{formatPayload(selectedLog.oldValue)}</pre>
                  ) : (
                    <span className="italic text-slate-400">null (Không có payload trước)</span>
                  )}
                </div>
              </div>

              <div className="flex flex-col">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold text-success">Response</span>
                  {selectedLog.newValue != null && (
                    <button
                      type="button"
                      onClick={() => handleCopy(selectedLog.newValue, false)}
                      className="inline-flex items-center gap-1 text-[11px] text-text-muted hover:text-text"
                    >
                      {copiedNew ? (
                        <Check size={12} className="text-success" />
                      ) : (
                        <Copy size={12} />
                      )}
                      {copiedNew ? 'Đã sao chép' : 'Sao chép'}
                    </button>
                  )}
                </div>
                <div className="max-h-[350px] flex-1 overflow-auto rounded-xl bg-slate-900 p-3 font-mono text-[11px] text-sky-400">
                  {selectedLog.newValue != null ? (
                    <pre>{formatPayload(selectedLog.newValue)}</pre>
                  ) : (
                    <span className="italic text-slate-400">null (Không có payload sau)</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </ListPage>
  );
}
