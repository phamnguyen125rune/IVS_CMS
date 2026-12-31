/* eslint-disable @next/next/no-img-element */
'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle, ImagePlus, Reply, RotateCcw, Trash2, X } from 'lucide-react';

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
import type { FormCategory, FormDetail } from '@/types/contact.type';
import { formatDate } from '@/utils/format';

type ConsultationTab = 'forms' | 'categories';

const BULK_CONCURRENCY = 10;

const STATUS_CONFIG: Record<string, { label: string }> = {
  new: { label: 'Mới' },
  read: { label: 'Đã xem' },
  replied: { label: 'Đã phản hồi' },
};

function createEmptyFormFilters() {
  const { fromDate, toDate } = getDefaultDateRange();
  return {
    search: '',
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

function getStatus(contact: FormDetail) {
  return contact.status?.toLowerCase() || 'new';
}

export default function Contacts({ mode = 'forms' }: { mode?: ConsultationTab }) {
  const toast = useToast();
  const categoryFormId = useId();

  const [activeTab, setActiveTab] = useState<ConsultationTab>(mode);
  const [contactList, setContactList] = useState<FormDetail[]>([]);
  const [categories, setCategories] = useState<FormCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const [formFilterValues, setFormFilterValues] =
    useState<Record<string, string>>(createEmptyFormFilters);
  const [appliedFormFilters, setAppliedFormFilters] =
    useState<Record<string, string>>(createEmptyFormFilters);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalElements, setTotalElements] = useState(0);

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

  const [viewContact, setViewContact] = useState<FormDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [replyContact, setReplyContact] = useState<FormDetail | null>(null);
  const [replyImage, setReplyImage] = useState<File | null>(null);
  const [replyImagePreview, setReplyImagePreview] = useState<string | null>(null);
  const [unreplyTargets, setUnreplyTargets] = useState<FormDetail[] | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const [categoryModal, setCategoryModal] = useState<{
    mode: 'create' | 'edit';
    category?: FormCategory;
  } | null>(null);
  const [categoryName, setCategoryName] = useState('');

  const lastClientFetchKeyRef = useRef<string | null>(null);
  const fetchRequestIdRef = useRef(0);

  const isFormsTab = activeTab === 'forms';
  const appliedSearch = appliedFormFilters.search ?? '';
  const statusFilter = appliedFormFilters.status ?? 'ALL';
  const appliedFromDate = appliedFormFilters.fromDate ?? '';
  const appliedToDate = appliedFormFilters.toDate ?? '';
  const useClientPagination = Boolean(appliedFromDate || appliedToDate);

  useEffect(() => {
    if (!replyImagePreview) return;
    return () => URL.revokeObjectURL(replyImagePreview);
  }, [replyImagePreview]);

  const fetchContacts = useCallback(async () => {
    const requestId = fetchRequestIdRef.current + 1;
    fetchRequestIdRef.current = requestId;
    setLoading(true);
    setError(null);

    try {
      if (useClientPagination) {
        const requestSize = 100;
        const firstResponse = await FormDetailService.getFormDetails(
          1,
          requestSize,
          statusFilter,
          appliedSearch
        );
        const data = firstResponse.data;
        const contacts = [...(data?.result ?? [])];
        const total = data?.meta?.total ?? contacts.length;
        const actualPageSize = data?.meta?.pageSize || requestSize;
        const pageCount = Math.max(data?.meta?.pages ?? 0, Math.ceil(total / actualPageSize));

        for (let currentPage = 2; currentPage <= pageCount; currentPage += 1) {
          const response = await FormDetailService.getFormDetails(
            currentPage,
            requestSize,
            statusFilter,
            appliedSearch
          );
          if (requestId !== fetchRequestIdRef.current) return;
          contacts.push(...(response.data?.result ?? []));
        }

        if (requestId !== fetchRequestIdRef.current) return;

        const fromTime = appliedFromDate
          ? new Date(`${appliedFromDate}T00:00:00`).getTime()
          : Number.NEGATIVE_INFINITY;
        const toTime = appliedToDate
          ? new Date(`${appliedToDate}T23:59:59.999`).getTime()
          : Number.POSITIVE_INFINITY;
        const filtered = contacts.filter((contact) => {
          const createdTime = new Date(contact.createdAt).getTime();
          return !Number.isNaN(createdTime) && createdTime >= fromTime && createdTime <= toTime;
        });

        setContactList(filtered);
        setTotalElements(filtered.length);
      } else {
        const response = await FormDetailService.getFormDetails(
          page,
          pageSize,
          statusFilter,
          appliedSearch
        );
        if (requestId !== fetchRequestIdRef.current) return;
        const contacts = response.data?.result ?? [];
        const serverPageSize = response.data?.meta?.pageSize;
        if (serverPageSize && serverPageSize > 0 && serverPageSize !== pageSize) {
          setPageSize(serverPageSize);
          setPage(1);
          return;
        }
        setContactList(contacts);
        setTotalElements(response.data?.meta?.total ?? contacts.length);
      }
    } catch (err: unknown) {
      if (requestId !== fetchRequestIdRef.current) return;
      console.error('Lỗi khi tải danh sách form:', err);
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách đơn tư vấn.');
      setContactList([]);
      setTotalElements(0);
    } finally {
      if (requestId === fetchRequestIdRef.current) setLoading(false);
    }
  }, [
    page,
    pageSize,
    statusFilter,
    appliedSearch,
    appliedFromDate,
    appliedToDate,
    useClientPagination,
  ]);

  useEffect(() => {
    if (useClientPagination) {
      const filterKey = `${statusFilter}\u0000${appliedSearch.trim()}\u0000${appliedFromDate}\u0000${appliedToDate}`;
      if (lastClientFetchKeyRef.current === filterKey) return;
      lastClientFetchKeyRef.current = filterKey;
    } else {
      lastClientFetchKeyRef.current = null;
    }
    void fetchContacts();
  }, [
    fetchContacts,
    useClientPagination,
    statusFilter,
    appliedSearch,
    appliedFromDate,
    appliedToDate,
  ]);

  const fetchCategories = useCallback(async () => {
    setCategoriesLoading(true);
    setCategoriesError(null);
    try {
      const response = await FormDetailService.getAllCategories();
      setCategories(response.data ?? []);
    } catch (err: unknown) {
      console.error('Lỗi khi tải danh mục đơn tư vấn:', err);
      setCategoriesError(err instanceof Error ? err.message : 'Không thể tải danh mục đơn tư vấn.');
      setCategories([]);
    } finally {
      setCategoriesLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchCategories();
  }, [fetchCategories]);

  const totalPages = Math.max(1, Math.ceil(totalElements / pageSize));
  const visibleContacts = useClientPagination
    ? contactList.slice((page - 1) * pageSize, page * pageSize)
    : contactList;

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

  const newCount = contactList.filter((contact) => getStatus(contact) === 'new').length;

  useAdminPageHeader({
    title: 'Quản lý đơn tư vấn',
    description: isFormsTab
      ? `${newCount} đơn tư vấn mới chờ xử lý`
      : 'Danh sách danh mục đơn tư vấn',
  });

  const visibleFormIds = new Set(visibleContacts.map((item) => item.formId));
  const visibleCategoryIds = new Set(paginatedCategories.map((item) => item.formCategoryId));
  const visibleIds = isFormsTab ? visibleFormIds : visibleCategoryIds;
  const validSelectedIds = selectedIds.filter((id) => visibleIds.has(id));
  const selectedContacts = visibleContacts.filter((item) => validSelectedIds.includes(item.formId));
  const selectedCategories = paginatedCategories.filter((item) =>
    validSelectedIds.includes(item.formCategoryId)
  );

  function clearSelection() {
    setSelectedIds([]);
  }

  function handleTabChange(nextTab: string) {
    clearSelection();
    setActiveTab(nextTab as ConsultationTab);
  }

  function handleToggleRow(rowKey: string | number) {
    const id = Number(rowKey);
    setSelectedIds((current) => {
      const active = current.filter((item) => visibleIds.has(item));
      return active.includes(id) ? active.filter((item) => item !== id) : [...active, id];
    });
  }

  function handleTogglePage(checked: boolean) {
    if (isFormsTab) {
      setSelectedIds(checked ? visibleContacts.map((item) => item.formId) : []);
    } else {
      setSelectedIds(checked ? paginatedCategories.map((item) => item.formCategoryId) : []);
    }
  }

  const handleView = async (contact: FormDetail) => {
    if (!contact.formId) return;
    setViewContact(contact);
    setDetailLoading(true);
    try {
      const response = await FormDetailService.getFormDetailById(contact.formId);
      if (response.data) setViewContact(response.data);

      if (contact.status?.toLowerCase() === 'new') {
        const statusResponse = await FormDetailService.updateFormDetailStatus(
          contact.formId,
          'read'
        );
        if (statusResponse.data) setViewContact(statusResponse.data);
        await fetchContacts();
      }
    } catch (err) {
      console.error('Lỗi khi lấy chi tiết đơn tư vấn:', err);
    } finally {
      setDetailLoading(false);
    }
  };

  const clearReplyImage = () => {
    setReplyImage(null);
    setReplyImagePreview(null);
  };

  const handleCloseReply = () => {
    setReplyContact(null);
    clearReplyImage();
  };

  const handleReplyImageChange = (file: File | undefined) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      toast.error('Chỉ chấp nhận ảnh JPG, PNG, WEBP hoặc GIF.');
      return;
    }
    setReplyImagePreview(URL.createObjectURL(file));
    setReplyImage(file);
  };

  const handleConfirmReplied = async () => {
    if (!replyContact?.formId || actionLoading) return;
    setActionLoading(true);
    try {
      const response = await FormDetailService.updateFormDetailStatus(
        replyContact.formId,
        'replied',
        replyImage
      );
      if (viewContact?.formId === replyContact.formId && response.data) {
        setViewContact(response.data);
      }
      setReplyContact(null);
      clearReplyImage();
      clearSelection();
      toast.success('Đã cập nhật thành Đã phản hồi.');
      await fetchContacts();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Cập nhật trạng thái thất bại.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmUnreply = async () => {
    if (!unreplyTargets?.length || actionLoading) return;
    setActionLoading(true);
    try {
      const results = await runInBatches(unreplyTargets, async (item) => {
        await FormDetailService.updateFormDetailStatus(item.formId, 'read');
      });
      const succeeded = results.filter((result) => result.status === 'fulfilled').length;
      const failed = results.length - succeeded;

      if (succeeded > 0) {
        await fetchContacts();
        clearSelection();
      }
      setUnreplyTargets(null);

      if (failed === 0) {
        toast.success(`Đã chuyển ${succeeded} đơn tư vấn về Chưa phản hồi.`);
      } else {
        toast.error(`Đã cập nhật ${succeeded} đơn; ${failed} đơn thất bại.`);
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Cập nhật trạng thái thất bại.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRequestMarkReplied = () => {
    if (actionLoading) {
      toast.warning('Đang xử lý thao tác khác. Vui lòng đợi.');
      return;
    }
    if (selectedContacts.length !== 1) {
      toast.warning('Vui lòng chọn đúng một đơn tư vấn để đánh dấu đã phản hồi.');
      return;
    }
    if (getStatus(selectedContacts[0]) === 'replied') {
      toast.warning('Đơn tư vấn này đã ở trạng thái Đã phản hồi.');
      return;
    }
    clearReplyImage();
    setReplyContact(selectedContacts[0]);
  };

  const handleRequestUnreply = () => {
    if (actionLoading) {
      toast.warning('Đang xử lý thao tác khác. Vui lòng đợi.');
      return;
    }
    if (selectedContacts.length === 0) {
      toast.warning('Vui lòng chọn ít nhất một đơn tư vấn.');
      return;
    }
    if (selectedContacts.some((item) => getStatus(item) !== 'replied')) {
      toast.warning(
        'Chỉ có thể chuyển về chưa phản hồi với các đơn đang ở trạng thái Đã phản hồi.'
      );
      return;
    }
    setUnreplyTargets(selectedContacts);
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
      if (categoryModal?.mode === 'edit' && categoryModal.category) {
        await FormDetailService.updateCategory(categoryModal.category.formCategoryId, trimmedName);
        toast.success('Đã cập nhật danh mục đơn tư vấn.');
      } else {
        await FormDetailService.createCategory(trimmedName);
        toast.success('Đã thêm danh mục đơn tư vấn.');
      }
      setCategoryModal(null);
      await fetchCategories();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Không thể lưu danh mục đơn tư vấn.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmBulkDelete = async () => {
    if (validSelectedIds.length === 0 || actionLoading) return;
    setActionLoading(true);
    try {
      const results = await runInBatches(validSelectedIds, async (id) => {
        if (isFormsTab) {
          await FormDetailService.deleteFormDetail(id);
        } else {
          await FormDetailService.deleteCategory(id);
        }
      });

      const succeededIds = results.flatMap((result) =>
        result.status === 'fulfilled' ? [result.value] : []
      );
      const failed = results.length - succeededIds.length;
      const targetLabel = isFormsTab ? 'đơn tư vấn' : 'danh mục đơn tư vấn';

      if (succeededIds.length > 0) {
        if (viewContact && isFormsTab && succeededIds.includes(viewContact.formId)) {
          setViewContact(null);
        }
        if (isFormsTab) await fetchContacts();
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

  const formColumns: ListDataGridColumn<FormDetail>[] = [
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
      header: 'Người liên hệ',
      align: 'left',
      className: 'min-w-[180px]',
      render: (contact) => (
        <span
          className="block truncate font-medium text-text"
          title={contact.fullName || undefined}
        >
          {contact.fullName || 'Không có tên'}
        </span>
      ),
    },
    {
      key: 'email',
      header: 'Mail',
      align: 'left',
      className: 'min-w-[200px]',
      render: (contact) => (
        <span className="block truncate text-text-secondary" title={contact.email || undefined}>
          {contact.email || '—'}
        </span>
      ),
    },
    {
      key: 'phoneNumber',
      header: 'SĐT',
      align: 'left',
      className: 'w-36',
      nowrap: true,
      render: (contact) => (
        <span className="tabular-nums text-text-secondary">{contact.phoneNumber || '—'}</span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      align: 'center',
      className: 'w-36',
      nowrap: true,
      render: (contact) => {
        const config = STATUS_CONFIG[getStatus(contact)] ?? STATUS_CONFIG.new;
        return <span className="text-text-secondary">{config.label}</span>;
      },
    },
    {
      key: 'createdAt',
      header: 'Thời gian',
      align: 'center',
      className: 'w-44',
      nowrap: true,
      render: (contact) => <span className="text-text-muted">{formatDate(contact.createdAt)}</span>,
    },
  ];

  const categoryColumns: ListDataGridColumn<FormCategory>[] = [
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
      render: (category) => (
        <span className="block truncate font-medium text-text" title={category.categoryName}>
          {category.categoryName}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Ngày tạo',
      align: 'center',
      className: 'w-44',
      nowrap: true,
      render: (category) => (
        <span className="text-text-secondary">{formatDate(category.createdAt ?? undefined)}</span>
      ),
    },
    {
      key: 'updatedAt',
      header: 'Ngày cập nhật',
      align: 'center',
      className: 'w-44',
      nowrap: true,
      render: (category) => (
        <span className="text-text-secondary">{formatDate(category.updatedAt ?? undefined)}</span>
      ),
    },
  ];

  const formFilterFields: ListSearchField[] = [
    { name: 'search', label: 'Từ khóa', type: 'text', placeholder: 'Tìm theo tên, email...' },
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
      max: formFilterValues.toDate || undefined,
    },
    {
      name: 'toDate',
      label: 'Đến ngày',
      type: 'date',
      min: formFilterValues.fromDate || undefined,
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

  const extraActions: ListExtraAction[] = isFormsTab
    ? [
        {
          key: 'mark-replied',
          label: 'Đã phản hồi',
          icon: Reply,
          onClick: handleRequestMarkReplied,
          variant: 'primary',
          style: LIST_BUTTON_STYLES.success,
        },
        {
          key: 'mark-unread',
          label: 'Chưa phản hồi',
          icon: RotateCcw,
          onClick: handleRequestUnreply,
          variant: 'primary',
          style: LIST_BUTTON_STYLES.warningLight,
        },
      ]
    : [];

  const currentError = isFormsTab ? error : categoriesError;

  return (
    <ListPage>
      <div className="flex w-full justify-end">
        <ListActionBar
          selectedCount={validSelectedIds.length}
          busy={actionLoading}
          onCreate={
            !isFormsTab
              ? () => {
                  setCategoryName('');
                  setCategoryModal({ mode: 'create' });
                }
              : undefined
          }
          onView={isFormsTab ? () => void handleView(selectedContacts[0]) : undefined}
          onEdit={
            !isFormsTab
              ? () => {
                  setCategoryName(selectedCategories[0].categoryName);
                  setCategoryModal({ mode: 'edit', category: selectedCategories[0] });
                }
              : undefined
          }
          onDelete={() => setBulkDeleteOpen(true)}
          canCreate={!isFormsTab}
          canView={isFormsTab && selectedContacts.length === 1}
          canEdit={!isFormsTab && selectedCategories.length === 1}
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
            onClick={() => void (isFormsTab ? fetchContacts() : fetchCategories())}
            className="shrink-0 font-semibold underline transition-opacity hover:opacity-80"
          >
            Thử lại
          </button>
        </div>
      )}

      <ListSearchFilters
        fields={isFormsTab ? formFilterFields : categoryFilterFields}
        values={isFormsTab ? formFilterValues : categoryFilterValues}
        tabs={
          <ListTabs
            label="Phân loại quản lý đơn tư vấn"
            activeTab={activeTab}
            onChange={handleTabChange}
            tabs={[
              { key: 'forms', label: 'Danh sách đơn', count: totalElements },
              { key: 'categories', label: 'Danh mục đơn', count: categories.length },
            ]}
          />
        }
        onChange={(name, value) => {
          if (isFormsTab) setFormFilterValues((prev) => ({ ...prev, [name]: value }));
          else setCategoryFilterValues((prev) => ({ ...prev, [name]: value }));
        }}
        onSearch={() => {
          clearSelection();
          if (isFormsTab) {
            if (
              formFilterValues.fromDate &&
              formFilterValues.toDate &&
              formFilterValues.fromDate > formFilterValues.toDate
            ) {
              toast.warning('Từ ngày phải nhỏ hơn hoặc bằng Đến ngày.');
              return;
            }
            setAppliedFormFilters({ ...formFilterValues });
            setPage(1);
          } else {
            setAppliedCategoryFilters({ ...categoryFilterValues });
            setCategoryPage(1);
          }
        }}
        onReset={() => {
          clearSelection();
          if (isFormsTab) {
            const nextFilters = createEmptyFormFilters();
            setFormFilterValues(nextFilters);
            setAppliedFormFilters(nextFilters);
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
        compactFieldName={isFormsTab ? 'search' : 'name'}
        compactPlaceholder={isFormsTab ? 'Tìm theo tên, email...' : 'Tìm kiếm theo tên...'}
      />

      {isFormsTab ? (
        <>
          <ListDataGrid
            rows={visibleContacts}
            columns={formColumns}
            rowKey={(item) => item.formId}
            loading={loading}
            emptyText="Không tìm thấy đơn tư vấn nào."
            startIndex={(page - 1) * pageSize}
            selectedRowKeys={validSelectedIds}
            minWidth="920px"
            onToggleRow={handleToggleRow}
            onTogglePage={handleTogglePage}
          />

          <ListPagination
            totalItems={totalElements}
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
            rowKey={(item) => item.formCategoryId}
            loading={categoriesLoading}
            emptyText="Chưa có danh mục đơn tư vấn."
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

      {viewContact && (
        <Modal
          open
          onClose={() => setViewContact(null)}
          size="lg"
          title="Chi tiết đơn tư vấn"
          footer={
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  type="button"
                  size="compact"
                  disabled={actionLoading}
                  onClick={() => {
                    const target = viewContact;
                    setViewContact(null);
                    if (getStatus(target) === 'replied') {
                      setUnreplyTargets([target]);
                    } else {
                      clearReplyImage();
                      setReplyContact(target);
                    }
                  }}
                  style={
                    getStatus(viewContact) === 'replied'
                      ? LIST_BUTTON_STYLES.warningLight
                      : LIST_BUTTON_STYLES.success
                  }
                  className="hover:brightness-90"
                >
                  <Reply className="h-3.5 w-3.5" />
                  {getStatus(viewContact) === 'replied' ? 'Chưa phản hồi' : 'Đã phản hồi'}
                </Button>

                <Button
                  type="button"
                  variant="danger"
                  size="compact"
                  disabled={actionLoading}
                  onClick={() => {
                    setSelectedIds([viewContact.formId]);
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
                onClick={() => setViewContact(null)}
                className="ml-auto"
              >
                Đóng
              </Button>
            </div>
          }
        >
          {detailLoading ? (
            <ContactDetailSkeleton />
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <DetailField label="Họ và tên" value={viewContact.fullName || '—'} />
                <DetailField label="Email" value={viewContact.email || '—'} />
                <DetailField label="Số điện thoại" value={viewContact.phoneNumber || '—'} />
                <DetailField label="Công ty" value={viewContact.company || '—'} />
                <DetailField
                  label="Danh mục yêu cầu"
                  value={
                    categories.find(
                      (category) => category.formCategoryId === viewContact.formCategoryId
                    )?.categoryName || '—'
                  }
                />
                <DetailField label="Thời gian gửi" value={formatDate(viewContact.createdAt)} />
                <DetailField
                  label="Trạng thái"
                  value={STATUS_CONFIG[getStatus(viewContact)]?.label || getStatus(viewContact)}
                />
              </div>

              <div>
                <span className="mb-1 block text-xs font-medium text-text-muted">Nội dung</span>
                <div className="whitespace-pre-wrap rounded-xl border border-border bg-surface-secondary p-4 text-sm leading-relaxed text-text-secondary">
                  {viewContact.message || '—'}
                </div>
              </div>

              {viewContact.replyMessage && (
                <div>
                  <span className="mb-1 block text-xs font-medium text-text-muted">
                    Nội dung phản hồi
                  </span>
                  <div className="whitespace-pre-wrap rounded-xl border border-border bg-success-light p-4 text-sm leading-relaxed text-text-secondary">
                    {viewContact.replyMessage}
                  </div>
                </div>
              )}

              {viewContact.replyImageUrl && (
                <div>
                  <span className="mb-1 block text-xs font-medium text-text-muted">
                    Ảnh minh chứng phản hồi
                  </span>
                  <a href={viewContact.replyImageUrl} target="_blank" rel="noreferrer">
                    <img
                      src={viewContact.replyImageUrl}
                      alt="Ảnh minh chứng phản hồi"
                      className="max-h-72 w-auto max-w-full rounded-xl border border-border object-contain"
                    />
                  </a>
                </div>
              )}
            </div>
          )}
        </Modal>
      )}

      {replyContact && (
        <Modal
          open
          onClose={() => !actionLoading && handleCloseReply()}
          size="md"
          title="Xác nhận đã phản hồi"
          description={`Xác nhận đã xử lý đơn tư vấn ${replyContact.formCode || ''}.`}
          footer={
            <>
              <Button
                type="button"
                variant="outline"
                size="compact"
                disabled={actionLoading}
                onClick={handleCloseReply}
              >
                Hủy
              </Button>
              <Button
                type="button"
                size="compact"
                loading={actionLoading}
                onClick={handleConfirmReplied}
                style={LIST_BUTTON_STYLES.success}
                className="hover:brightness-90"
              >
                {!actionLoading && <CheckCircle className="h-3.5 w-3.5" />}
                Xác nhận đã phản hồi
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            <p className="text-sm text-text-secondary">
              Đơn tư vấn từ <strong>{replyContact.fullName || 'khách hàng'}</strong> sẽ được đánh
              dấu đã phản hồi. Bạn có thể đính kèm ảnh minh chứng (không bắt buộc).
            </p>

            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-border px-4 py-5 text-sm font-medium text-text-secondary transition-colors hover:bg-hover">
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
              Chọn ảnh minh chứng
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                disabled={actionLoading}
                onChange={(event) => {
                  handleReplyImageChange(event.target.files?.[0]);
                  event.currentTarget.value = '';
                }}
                className="sr-only"
              />
            </label>

            {replyImage && replyImagePreview && (
              <div className="relative inline-flex max-w-full flex-col gap-2">
                <img
                  src={replyImagePreview}
                  alt="Xem trước ảnh minh chứng"
                  className="max-h-64 max-w-full rounded-xl border border-border object-contain"
                />
                <span className="max-w-sm truncate text-xs text-text-muted">{replyImage.name}</span>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={clearReplyImage}
                  className="absolute right-2 top-2 rounded-full bg-surface p-1.5 text-error shadow-sm"
                  aria-label="Xóa ảnh đã chọn"
                  title="Xóa ảnh đã chọn"
                >
                  <X size={15} />
                </button>
              </div>
            )}
          </div>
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

      {unreplyTargets && (
        <ConfirmDialog
          open
          onClose={() => setUnreplyTargets(null)}
          onConfirm={handleConfirmUnreply}
          title="Chuyển về chưa phản hồi?"
          message={`Chuyển ${unreplyTargets.length} đơn tư vấn đã chọn về trạng thái chưa phản hồi?`}
          confirmText="Đồng ý"
          cancelText="Hủy"
          loading={actionLoading}
          buttonSize="compact"
          cancelButtonStyle={LIST_BUTTON_STYLES.secondary}
          confirmButtonStyle={LIST_BUTTON_STYLES.warningLight}
        />
      )}

      {bulkDeleteOpen && (
        <ConfirmDialog
          open
          onClose={() => setBulkDeleteOpen(false)}
          onConfirm={handleConfirmBulkDelete}
          title={isFormsTab ? 'Xóa đơn tư vấn' : 'Xóa danh mục đơn tư vấn'}
          message={
            isFormsTab
              ? `Bạn có chắc chắn muốn xóa ${validSelectedIds.length} đơn tư vấn đã chọn?`
              : `Xóa ${validSelectedIds.length} danh mục đã chọn? Không thể xóa nếu danh mục đang được sử dụng.`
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

function ContactDetailSkeleton() {
  return (
    <SkeletonGroup label="Đang tải chi tiết đơn tư vấn..." className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {Array.from({ length: 7 }, (_, index) => (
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
        <Skeleton className="mb-1 h-3 w-16 rounded" />
        <Skeleton variant="block" className="h-24 w-full" />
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
