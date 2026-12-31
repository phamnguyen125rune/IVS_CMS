'use client';

import { useCallback, useEffect, useId, useMemo, useState, type FormEvent } from 'react';
import dynamic from 'next/dynamic';
import { AlertCircle, FileText, Reply, RotateCcw, Trash2 } from 'lucide-react';

import {
  getDefaultDateRange,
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
import {
  Button,
  ConfirmDialog,
  Input,
  Modal,
  Skeleton,
  SkeletonGroup,
  useToast,
} from '@/components/ui';
import { FormDetailService } from '@/services/contact.service';
import type { JobApplication, JobApplicationCategory } from '@/types/contact.type';
import { formatDate } from '@/utils/format';

const PdfViewer = dynamic(() => import('./PdfViewer'), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60">
      <div className="rounded-lg bg-surface p-4 text-sm text-text">Đang tải trình xem PDF...</div>
    </div>
  ),
});

type ApplicationTab = 'applications' | 'categories';

const BULK_CONCURRENCY = 10;

const STATUS_CONFIG: Record<string, { label: string }> = {
  new: { label: 'Mới' },
  read: { label: 'Đã xem' },
  replied: { label: 'Đã phản hồi' },
};

function createEmptyAppFilters() {
  const { fromDate, toDate } = getDefaultDateRange();
  return {
    search: '',
    position: '',
    status: 'ALL',
    fromDate,
    toDate,
  };
}

function createEmptyCategoryFilters() {
  const { fromDate, toDate } = getDefaultDateRange();
  return {
    name: '',
    fromDate,
    toDate,
  };
}

function getStatus(application: JobApplication) {
  return application.status?.toLowerCase() || 'new';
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

export default function JobApplications({
  initialTab = 'applications',
}: {
  initialTab?: ApplicationTab;
}) {
  const toast = useToast();
  const categoryFormId = useId();

  const [activeTab, setActiveTab] = useState<ApplicationTab>(initialTab);
  const [items, setItems] = useState<JobApplication[]>([]);
  const [categories, setCategories] = useState<JobApplicationCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const [appFilterValues, setAppFilterValues] =
    useState<Record<string, string>>(createEmptyAppFilters);
  const [appliedAppFilters, setAppliedAppFilters] =
    useState<Record<string, string>>(createEmptyAppFilters);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [categoryFilterValues, setCategoryFilterValues] = useState<Record<string, string>>(
    createEmptyCategoryFilters
  );
  const [appliedCategoryFilters, setAppliedCategoryFilters] = useState<Record<string, string>>(
    createEmptyCategoryFilters
  );
  const [categoryPage, setCategoryPage] = useState(1);
  const [categoryPageSize, setCategoryPageSize] = useState(10);

  const [searchCollapsed, setSearchCollapsed] = useState(true);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const [view, setView] = useState<JobApplication | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [previewCv, setPreviewCv] = useState<{ url: string; name: string } | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const [categoryModal, setCategoryModal] = useState<{
    mode: 'create' | 'edit';
    item?: JobApplicationCategory;
  } | null>(null);
  const [categoryName, setCategoryName] = useState('');

  const isApplicationsTab = activeTab === 'applications';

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
        search: appliedAppFilters.search ?? '',
        position: appliedAppFilters.position?.trim() || undefined,
        status: appliedAppFilters.status ?? 'ALL',
        fromDate: appliedAppFilters.fromDate ?? '',
        toDate: appliedAppFilters.toDate ?? '',
      });
      const data = response.data;
      const serverPageSize = data?.meta?.pageSize;
      if (serverPageSize && serverPageSize > 0 && serverPageSize !== pageSize) {
        setPageSize(serverPageSize);
        setPage(1);
        return;
      }
      setItems(data?.result ?? []);
      setTotal(data?.meta?.total ?? 0);
      setTotalPages(Math.max(1, data?.meta?.pages ?? 1));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách đơn ứng tuyển.');
      setItems([]);
      setTotal(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, appliedAppFilters]);

  useEffect(() => {
    void fetchItems();
  }, [fetchItems]);

  const fetchCategories = useCallback(async () => {
    setCategoriesLoading(true);
    setCategoriesError(null);
    try {
      const res = await FormDetailService.getJobApplicationCategories();
      setCategories(res.data ?? []);
    } catch (err: unknown) {
      setCategoriesError(
        err instanceof Error ? err.message : 'Không thể tải danh mục đơn ứng tuyển.'
      );
      setCategories([]);
    } finally {
      setCategoriesLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchCategories();
  }, [fetchCategories]);

  const filteredCategories = useMemo(() => {
    const keyword = (appliedCategoryFilters.name ?? '').trim().toLowerCase();
    const fromDate = appliedCategoryFilters.fromDate ?? '';
    const toDate = appliedCategoryFilters.toDate ?? '';

    return categories.filter((cat) => {
      const matchesName = !keyword || cat.categoryName.toLowerCase().includes(keyword);
      const createdDate = cat.createdAt ? cat.createdAt.slice(0, 10) : '';
      const matchesFromDate = !fromDate || (Boolean(createdDate) && createdDate >= fromDate);
      const matchesToDate = !toDate || (Boolean(createdDate) && createdDate <= toDate);
      return matchesName && matchesFromDate && matchesToDate;
    });
  }, [appliedCategoryFilters, categories]);

  const categoryTotalPages = Math.max(1, Math.ceil(filteredCategories.length / categoryPageSize));
  const paginatedCategories = useMemo(() => {
    const start = (categoryPage - 1) * categoryPageSize;
    return filteredCategories.slice(start, start + categoryPageSize);
  }, [filteredCategories, categoryPage, categoryPageSize]);

  useEffect(() => {
    if (categoryPage > categoryTotalPages) setCategoryPage(categoryTotalPages);
  }, [categoryPage, categoryTotalPages]);

  const newCount = items.filter((item) => getStatus(item) === 'new').length;

  useAdminPageHeader({
    title: 'Quản lý đơn ứng tuyển',
    description: isApplicationsTab
      ? `${newCount} đơn ứng tuyển mới chờ xử lý`
      : 'Danh sách danh mục đơn ứng tuyển',
  });

  const visibleAppIds = new Set(items.map((item) => item.applicationId));
  const visibleCategoryIds = new Set(paginatedCategories.map((item) => item.categoryId));
  const visibleIds = isApplicationsTab ? visibleAppIds : visibleCategoryIds;
  const validSelectedIds = selectedIds.filter((id) => visibleIds.has(id));
  const selectedApps = items.filter((item) => validSelectedIds.includes(item.applicationId));
  const selectedCategories = paginatedCategories.filter((item) =>
    validSelectedIds.includes(item.categoryId)
  );

  function clearSelection() {
    setSelectedIds([]);
  }

  function handleTabChange(nextTab: string) {
    clearSelection();
    setActiveTab(nextTab as ApplicationTab);
  }

  function handleToggleRow(rowKey: string | number) {
    const id = Number(rowKey);
    setSelectedIds((current) => {
      const active = current.filter((item) => visibleIds.has(item));
      return active.includes(id) ? active.filter((item) => item !== id) : [...active, id];
    });
  }

  function handleTogglePage(checked: boolean) {
    if (isApplicationsTab) {
      setSelectedIds(checked ? items.map((item) => item.applicationId) : []);
    } else {
      setSelectedIds(checked ? paginatedCategories.map((item) => item.categoryId) : []);
    }
  }

  const openDetail = async (item: JobApplication) => {
    setView(item);
    setDetailLoading(true);
    try {
      const response = await FormDetailService.getJobApplicationById(item.applicationId);
      setView(response.data ?? item);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Không thể tải chi tiết đơn ứng tuyển.');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleBulkStatus = async (nextStatus: 'replied' | 'read', targets: JobApplication[]) => {
    if (actionLoading) {
      toast.warning('Đang xử lý thao tác khác. Vui lòng đợi.');
      return;
    }
    if (targets.length === 0) {
      toast.warning('Vui lòng chọn ít nhất một đơn ứng tuyển.');
      return;
    }

    setActionLoading(true);
    try {
      const results = await runInBatches(targets, async (item) => {
        const response = await FormDetailService.updateJobApplicationStatus(
          item.applicationId,
          nextStatus,
          nextStatus === 'replied' ? 'Đã phản hồi đơn ứng tuyển' : undefined
        );
        if (view?.applicationId === item.applicationId && response.data) {
          setView(response.data);
        }
      });

      const succeeded = results.filter((result) => result.status === 'fulfilled').length;
      const failed = results.length - succeeded;

      if (succeeded > 0) {
        await fetchItems();
        clearSelection();
      }

      const label = nextStatus === 'replied' ? 'Đã phản hồi' : 'Chưa phản hồi';
      if (failed === 0) {
        toast.success(`Đã cập nhật ${succeeded} đơn ứng tuyển thành ${label}.`);
      } else {
        toast.error(`Đã cập nhật ${succeeded} đơn; ${failed} đơn thất bại.`);
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Không thể cập nhật trạng thái.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRequestPreviewCv = () => {
    if (selectedApps.length !== 1) {
      toast.warning('Vui lòng chọn đúng một đơn ứng tuyển để xem CV.');
      return;
    }
    const target = selectedApps[0];
    if (!target.cvUrl) {
      toast.warning('Đơn ứng tuyển này chưa có file CV.');
      return;
    }
    void openCvPreview(target);
  };

  const handleSaveCategory = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = categoryName.trim();
    if (!trimmedName) {
      toast.error('Vui lòng nhập tên danh mục.');
      return;
    }

    setActionLoading(true);
    try {
      if (categoryModal?.mode === 'edit' && categoryModal.item) {
        await FormDetailService.updateJobApplicationCategory(
          categoryModal.item.categoryId,
          trimmedName
        );
        toast.success('Đã cập nhật danh mục đơn ứng tuyển.');
      } else {
        await FormDetailService.createJobApplicationCategory(trimmedName);
        toast.success('Đã thêm danh mục đơn ứng tuyển.');
      }
      setCategoryModal(null);
      await fetchCategories();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Không thể lưu danh mục đơn ứng tuyển.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmBulkDelete = async () => {
    if (validSelectedIds.length === 0 || actionLoading) return;
    setActionLoading(true);
    try {
      const results = await runInBatches(validSelectedIds, async (id) => {
        if (isApplicationsTab) {
          await FormDetailService.deleteJobApplication(id);
        } else {
          await FormDetailService.deleteJobApplicationCategory(id);
        }
      });

      const succeededIds = results.flatMap((result) =>
        result.status === 'fulfilled' ? [result.value] : []
      );
      const failed = results.length - succeededIds.length;
      const targetLabel = isApplicationsTab ? 'đơn ứng tuyển' : 'danh mục đơn ứng tuyển';

      if (succeededIds.length > 0) {
        if (view && isApplicationsTab && succeededIds.includes(view.applicationId)) {
          setView(null);
        }
        if (isApplicationsTab) await fetchItems();
        else await fetchCategories();
        setSelectedIds((current) =>
          current.filter((id) => visibleIds.has(id) && !succeededIds.includes(id))
        );
      }
      setBulkDeleteOpen(false);

      if (failed === 0) {
        toast.success(`Đã xóa ${succeededIds.length} ${targetLabel}.`);
      } else if (succeededIds.length === 0) {
        toast.error(`Không thể xóa ${failed} ${targetLabel} đã chọn.`);
      } else {
        toast.error(`Đã xóa ${succeededIds.length} ${targetLabel}; ${failed} mục thất bại.`);
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Xóa thất bại.');
    } finally {
      setActionLoading(false);
    }
  };

  const appColumns: ListDataGridColumn<JobApplication>[] = [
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
      key: 'fullName',
      header: 'Người ứng tuyển',
      align: 'left',
      className: 'min-w-[170px]',
      render: (item) => (
        <span className="block truncate font-medium text-text" title={item.fullName || undefined}>
          {item.fullName || 'Không có tên'}
        </span>
      ),
    },
    {
      key: 'email',
      header: 'Mail',
      align: 'left',
      className: 'min-w-[190px]',
      render: (item) => (
        <span className="block truncate text-text-secondary" title={item.email || undefined}>
          {item.email || '—'}
        </span>
      ),
    },
    {
      key: 'phoneNumber',
      header: 'SĐT',
      align: 'left',
      className: 'w-36',
      nowrap: true,
      render: (item) => (
        <span className="tabular-nums text-text-secondary">{item.phoneNumber || '—'}</span>
      ),
    },
    {
      key: 'position',
      header: 'Vị trí',
      align: 'left',
      className: 'min-w-[160px]',
      render: (item) => (
        <span className="block truncate text-text-secondary" title={item.position || undefined}>
          {item.position || '—'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      align: 'center',
      className: 'w-36',
      nowrap: true,
      render: (item) => {
        const config = STATUS_CONFIG[getStatus(item)] ?? STATUS_CONFIG.new;
        return <span className="text-text-secondary">{config.label}</span>;
      },
    },
    {
      key: 'createdAt',
      header: 'Thời gian',
      align: 'center',
      className: 'w-44',
      nowrap: true,
      render: (item) => <span className="text-text-muted">{formatDate(item.createdAt)}</span>,
    },
  ];

  const categoryColumns: ListDataGridColumn<JobApplicationCategory>[] = [
    {
      key: 'index',
      header: 'STT',
      align: 'center',
      className: 'w-16',
      render: (_item, index) => (
        <span className="font-medium text-text-secondary">{index + 1}</span>
      ),
    },
    {
      key: 'categoryName',
      header: 'Tên danh mục',
      align: 'left',
      className: 'min-w-[240px]',
      render: (item) => (
        <span className="block truncate font-medium text-text" title={item.categoryName}>
          {item.categoryName}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Ngày tạo',
      align: 'center',
      className: 'w-44',
      nowrap: true,
      render: (item) => (
        <span className="text-text-secondary">{formatDate(item.createdAt ?? undefined)}</span>
      ),
    },
    {
      key: 'updatedAt',
      header: 'Ngày cập nhật',
      align: 'center',
      className: 'w-44',
      nowrap: true,
      render: (item) => (
        <span className="text-text-secondary">{formatDate(item.updatedAt ?? undefined)}</span>
      ),
    },
  ];

  const appFilterFields: ListSearchField[] = [
    { name: 'search', label: 'Từ khóa', type: 'text', placeholder: 'Tìm theo tên, email, SĐT...' },
    {
      name: 'position',
      label: 'Vị trí ứng tuyển',
      type: 'text',
      placeholder: 'Nhập vị trí...',
    },
    {
      name: 'status',
      label: 'Trạng thái',
      type: 'select',
      options: [
        { value: 'ALL', label: 'Tất cả trạng thái' },
        { value: 'new', label: 'Mới' },
        { value: 'read', label: 'Đã xem' },
        { value: 'replied', label: 'Đã phản hồi' },
      ],
    },
    {
      name: 'fromDate',
      label: 'Từ ngày',
      type: 'date',
      max: appFilterValues.toDate || undefined,
    },
    {
      name: 'toDate',
      label: 'Đến ngày',
      type: 'date',
      min: appFilterValues.fromDate || undefined,
    },
  ];

  const categoryFilterFields: ListSearchField[] = [
    { name: 'name', label: 'Tên danh mục', type: 'text', placeholder: 'Tìm kiếm theo tên...' },
    {
      name: 'fromDate',
      label: 'Từ ngày',
      type: 'date',
      max: categoryFilterValues.toDate || undefined,
    },
    {
      name: 'toDate',
      label: 'Đến ngày',
      type: 'date',
      min: categoryFilterValues.fromDate || undefined,
    },
  ];

  const extraActions: ListExtraAction[] = isApplicationsTab
    ? [
        {
          key: 'view-cv',
          label: 'Xem CV',
          icon: FileText,
          onClick: handleRequestPreviewCv,
          variant: 'primary',
          style: LIST_BUTTON_STYLES.info,
        },
        {
          key: 'mark-replied',
          label: 'Đã phản hồi',
          icon: Reply,
          onClick: () => {
            const targets = selectedApps.filter((item) => getStatus(item) !== 'replied');
            if (selectedApps.length > 0 && targets.length === 0) {
              toast.warning('Tất cả đơn đã chọn đang ở trạng thái Đã phản hồi.');
              return;
            }
            void handleBulkStatus('replied', targets);
          },
          variant: 'primary',
          style: LIST_BUTTON_STYLES.success,
        },
        {
          key: 'mark-read',
          label: 'Chưa phản hồi',
          icon: RotateCcw,
          onClick: () => {
            const targets = selectedApps.filter((item) => getStatus(item) === 'replied');
            if (selectedApps.length > 0 && targets.length === 0) {
              toast.warning('Chỉ có thể chuyển về chưa phản hồi với các đơn Đã phản hồi.');
              return;
            }
            void handleBulkStatus('read', targets);
          },
          variant: 'primary',
          style: LIST_BUTTON_STYLES.warningLight,
        },
      ]
    : [];

  const currentError = isApplicationsTab ? error : categoriesError;

  return (
    <ListPage>
      <div className="flex w-full justify-end">
        <ListActionBar
          selectedCount={validSelectedIds.length}
          busy={actionLoading}
          onCreate={
            !isApplicationsTab
              ? () => {
                  setCategoryName('');
                  setCategoryModal({ mode: 'create' });
                }
              : undefined
          }
          onView={isApplicationsTab ? () => void openDetail(selectedApps[0]) : undefined}
          onEdit={
            !isApplicationsTab
              ? () => {
                  setCategoryName(selectedCategories[0].categoryName);
                  setCategoryModal({ mode: 'edit', item: selectedCategories[0] });
                }
              : undefined
          }
          onDelete={() => setBulkDeleteOpen(true)}
          canCreate={!isApplicationsTab}
          canView={isApplicationsTab && selectedApps.length === 1}
          canEdit={!isApplicationsTab && selectedCategories.length === 1}
          canDelete={validSelectedIds.length > 0}
          extraActions={extraActions}
        />
      </div>

      {currentError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-error-light bg-error-light px-4 py-3 text-sm text-error"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {currentError}
          </span>
          <button
            type="button"
            onClick={() => void (isApplicationsTab ? fetchItems() : fetchCategories())}
            className="shrink-0 font-semibold underline transition-opacity hover:opacity-80"
          >
            Thử lại
          </button>
        </div>
      )}

      <ListSearchFilters
        fields={isApplicationsTab ? appFilterFields : categoryFilterFields}
        values={isApplicationsTab ? appFilterValues : categoryFilterValues}
        tabs={
          <ListTabs
            label="Phân loại quản lý đơn ứng tuyển"
            activeTab={activeTab}
            onChange={handleTabChange}
            tabs={[
              { key: 'applications', label: 'Danh sách đơn', count: total },
              { key: 'categories', label: 'Danh mục đơn', count: categories.length },
            ]}
          />
        }
        onChange={(name, value) => {
          if (isApplicationsTab) setAppFilterValues((prev) => ({ ...prev, [name]: value }));
          else setCategoryFilterValues((prev) => ({ ...prev, [name]: value }));
        }}
        onSearch={() => {
          clearSelection();
          if (isApplicationsTab) {
            if (
              appFilterValues.fromDate &&
              appFilterValues.toDate &&
              appFilterValues.fromDate > appFilterValues.toDate
            ) {
              toast.warning('Từ ngày phải nhỏ hơn hoặc bằng Đến ngày.');
              return;
            }
            setAppliedAppFilters({ ...appFilterValues });
            setPage(1);
          } else {
            setAppliedCategoryFilters({ ...categoryFilterValues });
            setCategoryPage(1);
          }
        }}
        onReset={() => {
          clearSelection();
          if (isApplicationsTab) {
            const nextFilters = createEmptyAppFilters();
            setAppFilterValues(nextFilters);
            setAppliedAppFilters(nextFilters);
            setPage(1);
          } else {
            const nextFilters = createEmptyCategoryFilters();
            setCategoryFilterValues(nextFilters);
            setAppliedCategoryFilters(nextFilters);
            setCategoryPage(1);
          }
        }}
        collapsed={searchCollapsed}
        onToggleCollapsed={() => setSearchCollapsed((collapsed) => !collapsed)}
        compactFieldName={isApplicationsTab ? 'search' : 'name'}
        compactPlaceholder={isApplicationsTab ? 'Tìm theo tên, email...' : 'Tìm kiếm theo tên...'}
      />

      {isApplicationsTab ? (
        <>
          <ListDataGrid
            rows={items}
            columns={appColumns}
            rowKey={(item) => item.applicationId}
            loading={loading}
            emptyText="Không có đơn ứng tuyển nào."
            startIndex={(page - 1) * pageSize}
            selectedRowKeys={validSelectedIds}
            minWidth="1040px"
            onToggleRow={handleToggleRow}
            onTogglePage={handleTogglePage}
          />

          <ListPagination
            totalItems={total}
            page={page}
            pageSize={pageSize}
            totalPages={totalPages}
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
        </>
      ) : (
        <>
          <ListDataGrid
            rows={paginatedCategories}
            columns={categoryColumns}
            rowKey={(item) => item.categoryId}
            loading={categoriesLoading}
            emptyText="Chưa có danh mục đơn ứng tuyển."
            startIndex={(categoryPage - 1) * categoryPageSize}
            selectedRowKeys={validSelectedIds}
            minWidth="640px"
            onToggleRow={handleToggleRow}
            onTogglePage={handleTogglePage}
          />

          <ListPagination
            totalItems={filteredCategories.length}
            page={categoryPage}
            pageSize={categoryPageSize}
            totalPages={categoryTotalPages}
            onPageSizeChange={(nextSize) => {
              clearSelection();
              setCategoryPageSize(nextSize);
              setCategoryPage(1);
            }}
            onPageChange={(nextPage) => {
              clearSelection();
              setCategoryPage(nextPage);
            }}
          />
        </>
      )}

      {view && (
        <Modal
          open
          onClose={() => setView(null)}
          size="lg"
          title="Chi tiết đơn ứng tuyển"
          footer={
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  type="button"
                  size="compact"
                  loading={actionLoading}
                  onClick={() =>
                    void handleBulkStatus(getStatus(view) === 'replied' ? 'read' : 'replied', [
                      view,
                    ])
                  }
                  style={
                    getStatus(view) === 'replied'
                      ? LIST_BUTTON_STYLES.warningLight
                      : LIST_BUTTON_STYLES.success
                  }
                  className="hover:brightness-90"
                >
                  {!actionLoading && <Reply className="h-3.5 w-3.5" />}
                  {getStatus(view) === 'replied' ? 'Chưa phản hồi' : 'Đã phản hồi'}
                </Button>

                <Button
                  type="button"
                  variant="danger"
                  size="compact"
                  disabled={actionLoading}
                  onClick={() => {
                    setSelectedIds([view.applicationId]);
                    setBulkDeleteOpen(true);
                  }}
                  style={LIST_BUTTON_STYLES.danger}
                  className="hover:brightness-90"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Xóa
                </Button>
              </div>

              <Button
                type="button"
                variant="outline"
                size="compact"
                onClick={() => setView(null)}
                className="ml-auto"
              >
                Đóng
              </Button>
            </div>
          }
        >
          {detailLoading ? (
            <ApplicationDetailSkeleton />
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <DetailField label="Họ và tên" value={view.fullName || '—'} />
                <DetailField label="Email" value={view.email || '—'} />
                <DetailField label="Số điện thoại" value={view.phoneNumber || '—'} />
                <DetailField label="Vị trí ứng tuyển" value={view.position || '—'} />
                <div className="rounded-xl border border-border bg-surface-secondary p-3">
                  <div className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                    Portfolio / LinkedIn / GitHub
                  </div>
                  <div className="mt-1 break-words text-sm font-medium text-text">
                    {view.portfolioUrl ? (
                      <a
                        href={view.portfolioUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary underline"
                      >
                        {view.portfolioUrl}
                      </a>
                    ) : (
                      '—'
                    )}
                  </div>
                </div>
                <DetailField label="Mức lương mong muốn" value={view.expectedSalary || '—'} />
                <DetailField label="Thời gian gửi" value={formatDate(view.createdAt)} />
                <DetailField
                  label="Trạng thái"
                  value={STATUS_CONFIG[getStatus(view)]?.label ?? getStatus(view)}
                />
              </div>

              <div>
                <div className="mb-1 text-xs font-medium text-text-muted">CV ứng viên</div>
                {view.cvUrl ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-border bg-surface-secondary p-4">
                    <div className="flex items-center gap-2">
                      <FileText className="h-5 w-5 text-primary" aria-hidden="true" />
                      <span className="text-sm text-text">{view.cvFileName || 'CV ứng viên'}</span>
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
                  <div className="text-sm text-text-muted">Chưa có file CV</div>
                )}
              </div>

              <div>
                <div className="mb-1 text-xs font-medium text-text-muted">
                  Giới thiệu ngắn / Ghi chú
                </div>
                <div className="whitespace-pre-wrap rounded-xl border border-border bg-surface-secondary p-3 text-sm text-text-secondary">
                  {view.note || '—'}
                </div>
              </div>

              {view.consentAccepted && (
                <div className="text-sm text-success">
                  ✓ Đã đồng ý xử lý thông tin cá nhân phục vụ tuyển dụng
                </div>
              )}

              {view.replyMessage && (
                <div>
                  <div className="mb-1 text-xs font-medium text-text-muted">
                    Nội dung đã phản hồi
                  </div>
                  <div className="whitespace-pre-wrap rounded-xl border border-border p-3 text-sm text-text-secondary">
                    {view.replyMessage}
                  </div>
                </div>
              )}
            </div>
          )}
        </Modal>
      )}

      {categoryModal && (
        <Modal
          open
          onClose={() => !actionLoading && setCategoryModal(null)}
          size="sm"
          title={categoryModal.mode === 'edit' ? 'Sửa danh mục' : 'Thêm danh mục'}
          footer={
            <>
              <Button
                type="button"
                variant="outline"
                size="compact"
                disabled={actionLoading}
                onClick={() => setCategoryModal(null)}
              >
                Hủy
              </Button>
              <Button
                type="submit"
                form={categoryFormId}
                size="compact"
                loading={actionLoading}
                disabled={!categoryName.trim()}
                style={LIST_BUTTON_STYLES.primary}
                className="hover:brightness-90"
              >
                {categoryModal.mode === 'edit' ? 'Lưu thay đổi' : 'Thêm danh mục'}
              </Button>
            </>
          }
        >
          <form id={categoryFormId} onSubmit={handleSaveCategory}>
            <Input
              label="Tên danh mục"
              autoFocus
              required
              maxLength={255}
              value={categoryName}
              onChange={(event) => setCategoryName(event.target.value)}
              disabled={actionLoading}
              placeholder="Nhập tên danh mục..."
            />
          </form>
        </Modal>
      )}

      {previewCv && (
        <PdfViewer
          fileUrl={previewCv.url}
          fileName={previewCv.name}
          onClose={() => setPreviewCv(null)}
        />
      )}

      {bulkDeleteOpen && (
        <ConfirmDialog
          open
          onClose={() => setBulkDeleteOpen(false)}
          onConfirm={handleConfirmBulkDelete}
          title={isApplicationsTab ? 'Xóa đơn ứng tuyển' : 'Xóa danh mục đơn ứng tuyển'}
          message={
            isApplicationsTab
              ? `Bạn có chắc muốn xóa ${validSelectedIds.length} đơn ứng tuyển đã chọn?`
              : `Xóa ${validSelectedIds.length} danh mục đã chọn?`
          }
          confirmText="Xác nhận xóa"
          cancelText="Hủy"
          danger
          loading={actionLoading}
          buttonSize="compact"
          cancelButtonStyle={LIST_BUTTON_STYLES.secondary}
          confirmButtonStyle={LIST_BUTTON_STYLES.danger}
        />
      )}
    </ListPage>
  );
}

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface-secondary p-3">
      <div className="text-xs font-semibold uppercase tracking-wide text-text-muted">{label}</div>
      <div className="mt-1 break-words text-sm font-medium text-text">{value}</div>
    </div>
  );
}

function ApplicationDetailSkeleton() {
  return (
    <SkeletonGroup label="Đang tải chi tiết đơn ứng tuyển..." className="space-y-4">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="rounded-xl border border-border p-3" aria-hidden="true">
            <div className="flex h-4 items-center">
              <Skeleton className="h-3 w-24 rounded" />
            </div>
            <div className="mt-1 flex h-5 items-center">
              <Skeleton className="h-4 w-36 rounded" />
            </div>
          </div>
        ))}
      </div>
      <div>
        <Skeleton className="mb-1 h-3 w-20 rounded" />
        <Skeleton variant="block" className="h-16 w-full" />
      </div>
    </SkeletonGroup>
  );
}

async function runInBatches<T>(items: T[], task: (item: T) => Promise<unknown>) {
  const results: PromiseSettledResult<T>[] = [];
  for (let offset = 0; offset < items.length; offset += BULK_CONCURRENCY) {
    const batch = items.slice(offset, offset + BULK_CONCURRENCY);
    results.push(
      ...(await Promise.allSettled(
        batch.map(async (item) => {
          await task(item);
          return item;
        })
      ))
    );
  }
  return results;
}
