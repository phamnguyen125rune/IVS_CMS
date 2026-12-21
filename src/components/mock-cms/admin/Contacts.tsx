'use client';

import {
  AlertCircle,
  CheckCircle,
  Clock,
  Eye,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  Reply,
  Search,
  Tags,
  Trash2,
  X,
} from 'lucide-react';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';

import { ConfirmDialog, useToast } from '@/components/ui';
import { FormDetailService } from '@/services/contact.service';

import type { FormCategory, FormDetail } from '@/types/contact.type';

/* =========================================================
   STATUS CONFIG
========================================================= */

const statusConfig: Record<
  string,
  {
    label: string;
    className: string;
    icon: typeof AlertCircle;
  }
> = {
  new: {
    label: 'Mới',
    className: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
    icon: AlertCircle,
  },

  read: {
    label: 'Đã xem',
    className: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    icon: Eye,
  },

  replied: {
    label: 'Đã phản hồi',
    className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
    icon: CheckCircle,
  },
};

/* =========================================================
   HELPERS
========================================================= */

function getStatus(contact: FormDetail) {
  return contact.status?.toLowerCase() || 'new';
}

function formatDate(value?: string) {
  if (!value) {
    return '—';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/* =========================================================
   COMPONENT
========================================================= */

export default function Contacts() {
  const toast = useToast();

  /* =======================================================
     LIST STATE
  ======================================================== */

  const [contactList, setContactList] = useState<FormDetail[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  /* =======================================================
     FILTER
  ======================================================== */

  const [searchInput, setSearchInput] = useState('');

  const [appliedSearch, setAppliedSearch] = useState('');

  const [statusFilter, setStatusFilter] = useState('ALL');

  const [page, setPage] = useState(1);

  const [pageInput, setPageInput] = useState('1');

  const [pageSize, setPageSize] = useState(10);

  const [fromDateInput, setFromDateInput] = useState('');

  const [toDateInput, setToDateInput] = useState('');

  const [appliedFromDate, setAppliedFromDate] = useState('');

  const [appliedToDate, setAppliedToDate] = useState('');

  const [totalElements, setTotalElements] = useState(0);
  const lastClientFetchKeyRef = useRef<string | null>(null);
  const fetchRequestIdRef = useRef(0);

  /* =======================================================
     MODALS
  ======================================================== */

  const [viewContact, setViewContact] = useState<FormDetail | null>(null);

  const [replyContact, setReplyContact] = useState<FormDetail | null>(null);

  const [deleteContact, setDeleteContact] = useState<FormDetail | null>(null);

  const [unreplyContact, setUnreplyContact] = useState<FormDetail | null>(null);

  const [activeTab, setActiveTab] = useState<'forms' | 'categories'>('forms');

  const [categories, setCategories] = useState<FormCategory[]>([]);

  const [categoriesLoading, setCategoriesLoading] = useState(false);

  const [categoriesError, setCategoriesError] = useState<string | null>(null);

  const [categoryModal, setCategoryModal] = useState<{
    mode: 'create' | 'edit';
    category?: FormCategory;
  } | null>(null);

  const [categoryToDelete, setCategoryToDelete] = useState<FormCategory | null>(null);

  const [categoryName, setCategoryName] = useState('');

  const [detailLoading, setDetailLoading] = useState(false);

  const [actionLoading, setActionLoading] = useState(false);

  const [replyImage, setReplyImage] = useState<File | null>(null);

  const [replyImagePreview, setReplyImagePreview] = useState<string | null>(null);

  useEffect(() => {
    if (!replyImagePreview) return;
    return () => URL.revokeObjectURL(replyImagePreview);
  }, [replyImagePreview]);

  /* =======================================================
     FETCH LIST
  ======================================================== */

  const useClientPagination = Boolean(appliedFromDate || appliedToDate || pageSize > 100);

  const fetchContacts = useCallback(async () => {
    const requestId = fetchRequestIdRef.current + 1;
    fetchRequestIdRef.current = requestId;
    setLoading(true);
    setError(null);

    try {
      if (useClientPagination) {
        const requestSize = appliedFromDate || appliedToDate ? 100 : pageSize;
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
          if (requestId !== fetchRequestIdRef.current) {
            return;
          }
          contacts.push(...(response.data?.result ?? []));
        }

        if (requestId !== fetchRequestIdRef.current) {
          return;
        }

        const fromTime = appliedFromDate
          ? new Date(`${appliedFromDate}T00:00:00`).getTime()
          : Number.NEGATIVE_INFINITY;
        const toTime = appliedToDate
          ? new Date(`${appliedToDate}T23:59:59.999`).getTime()
          : Number.POSITIVE_INFINITY;
        const filteredContacts = contacts.filter((contact) => {
          const createdTime = new Date(contact.createdAt).getTime();
          return !Number.isNaN(createdTime) && createdTime >= fromTime && createdTime <= toTime;
        });

        setContactList(filteredContacts);
        setTotalElements(filteredContacts.length);
      } else {
        const response = await FormDetailService.getFormDetails(
          page,
          pageSize,
          statusFilter,
          appliedSearch
        );
        if (requestId !== fetchRequestIdRef.current) {
          return;
        }
        const contacts = response.data?.result ?? [];
        setContactList(contacts);
        setTotalElements(response.data?.meta?.total ?? contacts.length);
      }
    } catch (err: unknown) {
      if (requestId !== fetchRequestIdRef.current) {
        return;
      }
      console.error('Lỗi khi tải danh sách form:', err);

      setError(err instanceof Error ? err.message : 'Không thể tải danh sách biểu mẫu.');

      setContactList([]);
      setTotalElements(0);
    } finally {
      if (requestId === fetchRequestIdRef.current) {
        setLoading(false);
      }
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

  /* =======================================================
     LOAD
  ======================================================== */

  useEffect(() => {
    if (useClientPagination) {
      const filterKey = `${statusFilter}\u0000${appliedSearch.trim()}\u0000${appliedFromDate}\u0000${appliedToDate}`;
      if (lastClientFetchKeyRef.current === filterKey) {
        return;
      }
      lastClientFetchKeyRef.current = filterKey;
    } else {
      lastClientFetchKeyRef.current = null;
    }

    fetchContacts();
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
      console.error('Lỗi khi tải danh mục biểu mẫu:', err);
      setCategoriesError(err instanceof Error ? err.message : 'Không thể tải danh mục biểu mẫu.');
      setCategories([]);
    } finally {
      setCategoriesLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  /* =======================================================
     SEARCH
  ======================================================== */

  const applySearchFilters = () => {
    if (fromDateInput && toDateInput && fromDateInput > toDateInput) {
      return;
    }

    setAppliedSearch(searchInput.trim());
    setAppliedFromDate(fromDateInput);
    setAppliedToDate(toDateInput);
    setPage(1);
    setPageInput('1');
  };

  /* =======================================================
     STATUS FILTER
  ======================================================== */

  const handleStatusFilter = (status: string) => {
    setStatusFilter(status);
    setPage(1);
    setPageInput('1');
  };

  const handlePageSizeChange = (value: string) => {
    setPageSize(Number(value));
    setPage(1);
    setPageInput('1');
  };

  const clearSearchFilters = () => {
    setSearchInput('');
    setAppliedSearch('');
    setFromDateInput('');
    setToDateInput('');
    setAppliedFromDate('');
    setAppliedToDate('');
    setStatusFilter('ALL');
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

  useEffect(() => {
    setPageInput(String(page));
  }, [page]);

  /* =======================================================
     VIEW DETAIL
  ======================================================== */

  const handleView = async (contact: FormDetail) => {
    const id = contact.formId;

    if (!id) {
      return;
    }

    setViewContact(contact);
    setDetailLoading(true);

    try {
      const response = await FormDetailService.getFormDetailById(id);

      /*
       * Backend:
       *
       * {
       *   statusCode: 200,
       *   message: "...",
       *   data: FormDetail
       * }
       */

      const detail = response.data;

      if (detail) {
        setViewContact(detail);
      }

      /*
       * NEW -> READ
       *
       * Backend đang sử dụng status lowercase.
       */
      if (contact.status?.toLowerCase() === 'new') {
        const statusResponse = await FormDetailService.updateFormDetailStatus(id, 'read');
        if (statusResponse.data) {
          setViewContact(statusResponse.data);
        }

        /*
         * Reload danh sách để cập nhật badge.
         */
        await fetchContacts();
      }
    } catch (err) {
      console.error('Lỗi khi lấy chi tiết form:', err);
    } finally {
      setDetailLoading(false);
    }
  };

  /* =======================================================
     REPLY
  ======================================================== */

  const handleOpenReply = (contact: FormDetail) => {
    setReplyContact(contact);
    clearReplyImage();
  };

  const clearReplyImage = () => {
    setReplyImage(null);
    setReplyImagePreview(null);
  };

  const handleCloseReply = () => {
    setReplyContact(null);
    clearReplyImage();
  };

  const handleUpdateStatus = async (
    contact: FormDetail,
    status: 'new' | 'read' | 'replied',
    image?: File | null
  ) => {
    const id = contact.formId;
    if (!id) return false;
    setActionLoading(true);
    try {
      const response = await FormDetailService.updateFormDetailStatus(id, status, image);
      if (viewContact?.formId === id && response.data) {
        setViewContact(response.data);
      }
      if (status === 'replied') {
        setReplyContact(null);
        clearReplyImage();
      }
      toast.success(
        status === 'replied' ? 'Đã cập nhật thành Đã phản hồi.' : 'Đã chuyển về Chưa phản hồi.'
      );
      await fetchContacts();
      return true;
    } catch (err: unknown) {
      console.error('Lỗi khi cập nhật trạng thái biểu mẫu:', err);
      toast.error(err instanceof Error ? err.message : 'Cập nhật trạng thái thất bại.');
      return false;
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleReplyStatus = (contact: FormDetail) => {
    if (getStatus(contact) === 'replied') {
      setUnreplyContact(contact);
      return;
    }

    handleOpenReply(contact);
    setViewContact(null);
  };

  const handleConfirmUnreply = async () => {
    if (!unreplyContact) return;

    const updated = await handleUpdateStatus(unreplyContact, 'read');
    if (updated) setUnreplyContact(null);
  };

  const handleConfirmReplied = async () => {
    if (replyContact) {
      await handleUpdateStatus(replyContact, 'replied', replyImage);
    }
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

  const openCreateCategory = () => {
    setCategoryName('');
    setCategoryModal({ mode: 'create' });
  };

  const openEditCategory = (category: FormCategory) => {
    setCategoryName(category.categoryName);
    setCategoryModal({ mode: 'edit', category });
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
        toast.success('Đã cập nhật danh mục biểu mẫu.');
      } else {
        await FormDetailService.createCategory(trimmedName);
        toast.success('Đã thêm danh mục biểu mẫu.');
      }
      setCategoryModal(null);
      await fetchCategories();
    } catch (err: unknown) {
      console.error('Lỗi khi lưu danh mục biểu mẫu:', err);
      toast.error(err instanceof Error ? err.message : 'Không thể lưu danh mục biểu mẫu.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteCategory = async () => {
    if (!categoryToDelete) return;
    setActionLoading(true);
    try {
      await FormDetailService.deleteCategory(categoryToDelete.formCategoryId);
      setCategoryToDelete(null);
      toast.success('Đã xóa danh mục biểu mẫu.');
      await fetchCategories();
    } catch (err: unknown) {
      console.error('Lỗi khi xóa danh mục biểu mẫu:', err);
      toast.error(
        err instanceof Error
          ? err.message
          : 'Không thể xóa danh mục. Danh mục có thể đang được biểu mẫu sử dụng.'
      );
    } finally {
      setActionLoading(false);
    }
  };

  /* =======================================================
     DELETE
  ======================================================== */

  const handleDelete = async () => {
    if (!deleteContact) {
      return;
    }

    const id = deleteContact.formId;

    if (!id) {
      return;
    }

    setActionLoading(true);

    try {
      await FormDetailService.deleteFormDetail(id);

      setDeleteContact(null);
      toast.success('Đã xóa biểu mẫu.');

      /*
       * Reload dữ liệu sau khi xóa.
       */
      await fetchContacts();
    } catch (err: unknown) {
      console.error('Lỗi khi xóa form:', err);

      toast.error(err instanceof Error ? err.message : 'Xóa biểu mẫu thất bại.');
    } finally {
      setActionLoading(false);
    }
  };

  /* =======================================================
     NEW COUNT
  ======================================================== */

  const newCount = contactList.filter((contact) => contact.status?.toLowerCase() === 'new').length;

  /* =======================================================
     PAGINATION
  ======================================================== */

  const totalPages = Math.max(1, Math.ceil(totalElements / pageSize));
  const visibleContacts = useClientPagination
    ? contactList.slice((page - 1) * pageSize, page * pageSize)
    : contactList;

  /* =======================================================
     RENDER
  ======================================================== */

  return (
    <div
      className="relative p-6"
      style={{
        color: 'var(--text)',
      }}
    >
      {/* =================================================
          HEADER
      ================================================== */}

      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1
            className="
              font-display text-xl
              font-bold
            "
            style={{
              color: 'var(--text)',
            }}
          >
            Quản lý Biểu mẫu
          </h1>

          <p
            className="mt-0.5 text-sm"
            style={{
              color: 'var(--text-secondary)',
            }}
          >
            {newCount} biểu mẫu mới chờ xử lý
          </p>
        </div>
      </div>

      <div
        className="mb-5 flex gap-2 border-b"
        style={{ borderColor: 'var(--border)' }}
        role="tablist"
        aria-label="Quản lý biểu mẫu"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'forms'}
          onClick={() => setActiveTab('forms')}
          className="border-b-2 px-4 py-2.5 text-sm font-semibold"
          style={{
            borderColor: activeTab === 'forms' ? 'var(--primary)' : 'transparent',
            color: activeTab === 'forms' ? 'var(--primary)' : 'var(--text-secondary)',
          }}
        >
          Danh sách biểu mẫu
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'categories'}
          onClick={() => setActiveTab('categories')}
          className="flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold"
          style={{
            borderColor: activeTab === 'categories' ? 'var(--primary)' : 'transparent',
            color: activeTab === 'categories' ? 'var(--primary)' : 'var(--text-secondary)',
          }}
        >
          <Tags size={15} />
          Danh mục biểu mẫu
        </button>
      </div>

      {activeTab === 'forms' ? (
        <>
          {/* =================================================
          ERROR
      ================================================== */}

          {error && (
            <div
              className="
            mb-5 flex items-center gap-2
            rounded-xl border px-4 py-3
            text-sm
          "
              style={{
                background: 'var(--error-light)',
                borderColor: 'var(--error)',
                color: 'var(--error)',
              }}
            >
              <AlertCircle size={16} />

              <span>{error}</span>

              <button
                type="button"
                onClick={fetchContacts}
                className="
              ml-auto rounded-lg
              px-3 py-1.5 text-xs
              font-semibold
            "
                style={{
                  background: 'var(--surface)',
                  color: 'var(--text)',
                }}
              >
                Thử lại
              </button>
            </div>
          )}

          {/* =================================================
          FILTERS
      ================================================== */}

          <div
            className="
          mb-5 flex flex-wrap gap-3
          rounded-xl border p-4
        "
            style={{
              background: 'var(--surface)',
              borderColor: 'var(--border)',
            }}
          >
            <div
              className="
            relative min-w-48 flex-1
          "
            >
              <Search
                size={15}
                className="
              absolute left-3 top-1/2
              -translate-y-1/2
            "
                style={{
                  color: 'var(--text-muted)',
                }}
              />

              <input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    applySearchFilters();
                  }
                }}
                placeholder="Tìm theo tên, email..."
                className="
              w-full rounded-lg
              border py-2 pl-9 pr-3
              text-sm outline-none
              focus:border-[var(--primary)]
            "
                style={{
                  background: 'var(--surface)',
                  color: 'var(--text)',
                  borderColor: 'var(--border)',
                }}
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-2 text-xs text-text-secondary">
                  Từ ngày
                  <input
                    type="date"
                    value={fromDateInput}
                    max={toDateInput || undefined}
                    onChange={(event) => setFromDateInput(event.target.value)}
                    className="rounded-lg border px-2 py-2 text-sm"
                    style={{
                      background: 'var(--surface)',
                      color: 'var(--text)',
                      borderColor: 'var(--border)',
                    }}
                  />
                </label>

                <label className="flex items-center gap-2 text-xs text-text-secondary">
                  Đến ngày
                  <input
                    type="date"
                    value={toDateInput}
                    min={fromDateInput || undefined}
                    onChange={(event) => setToDateInput(event.target.value)}
                    className="rounded-lg border px-2 py-2 text-sm"
                    style={{
                      background: 'var(--surface)',
                      color: 'var(--text)',
                      borderColor: 'var(--border)',
                    }}
                  />
                </label>

                <button
                  type="button"
                  onClick={applySearchFilters}
                  className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold"
                  style={{
                    background: 'var(--primary)',
                    color: 'var(--primary-foreground)',
                  }}
                >
                  <Search size={15} />
                  Tìm kiếm
                </button>

                {(searchInput.trim() ||
                  fromDateInput ||
                  toDateInput ||
                  appliedSearch ||
                  appliedFromDate ||
                  appliedToDate) && (
                  <button
                    type="button"
                    onClick={clearSearchFilters}
                    className="rounded-lg border px-3 py-2 text-xs font-medium"
                    style={{
                      borderColor: 'var(--border)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    Xóa lọc
                  </button>
                )}
              </div>

              {fromDateInput && toDateInput && fromDateInput > toDateInput && (
                <p className="text-xs text-red-600" role="alert">
                  Từ ngày phải nhỏ hơn hoặc bằng Đến ngày
                </p>
              )}
            </div>

            <div className="flex gap-1">
              {[
                {
                  value: 'ALL',
                  label: 'Tất cả',
                },
                {
                  value: 'new',
                  label: 'Mới',
                },
                {
                  value: 'read',
                  label: 'Đã xem',
                },
                {
                  value: 'replied',
                  label: 'Đã phản hồi',
                },
              ].map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => handleStatusFilter(item.value)}
                  className="
                rounded-lg px-3 py-2
                text-xs font-medium
                transition-colors
              "
                  style={
                    statusFilter === item.value
                      ? {
                          background: 'var(--primary)',
                          color: 'var(--primary-foreground)',
                        }
                      : {
                          color: 'var(--text-secondary)',
                        }
                  }
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* =================================================
          TABLE
      ================================================== */}

          <div
            className="
          overflow-hidden rounded-xl
          border
        "
            style={{
              background: 'var(--surface)',
              borderColor: 'var(--border)',
            }}
          >
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr
                    className="border-b"
                    style={{
                      background: 'var(--surface-secondary)',
                      borderColor: 'var(--border)',
                    }}
                  >
                    <th
                      className="
                    px-5 py-3 text-left
                    text-xs font-semibold
                    uppercase tracking-wide
                  "
                      style={{
                        color: 'var(--text-muted)',
                      }}
                    >
                      Người liên hệ
                    </th>

                    <th
                      className="
                    px-5 py-3 text-left
                    text-xs font-semibold
                    uppercase tracking-wide
                  "
                      style={{
                        color: 'var(--text-muted)',
                      }}
                    >
                      Mã biểu mẫu
                    </th>

                    <th
                      className="
                    px-5 py-3 text-left
                    text-xs font-semibold
                    uppercase tracking-wide
                  "
                      style={{
                        color: 'var(--text-muted)',
                      }}
                    >
                      Trạng thái
                    </th>

                    <th
                      className="
                    px-5 py-3 text-left
                    text-xs font-semibold
                    uppercase tracking-wide
                  "
                      style={{
                        color: 'var(--text-muted)',
                      }}
                    >
                      Thời gian
                    </th>

                    <th
                      className="
                    px-5 py-3 text-right
                    text-xs font-semibold
                    uppercase tracking-wide
                  "
                      style={{
                        color: 'var(--text-muted)',
                      }}
                    >
                      Hành động
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {/* =================================================
                  LOADING
              ================================================== */}

                  {loading ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-14">
                        <div
                          className="
                        flex flex-col
                        items-center
                        justify-center
                        gap-3
                      "
                          style={{
                            color: 'var(--text-muted)',
                          }}
                        >
                          <Loader2 size={24} className="animate-spin" />

                          <span className="text-sm">Đang tải danh sách biểu mẫu...</span>
                        </div>
                      </td>
                    </tr>
                  ) : visibleContacts.length > 0 ? (
                    visibleContacts.map((contact) => {
                      const status = getStatus(contact);

                      const config = statusConfig[status] ?? statusConfig.new;

                      const StatusIcon = config.icon;

                      return (
                        <tr
                          key={contact.formId}
                          className="
                          border-t
                          transition-colors
                        "
                          style={{
                            borderColor: 'var(--border)',
                          }}
                        >
                          {/* CONTACT */}

                          <td className="px-5 py-3.5">
                            <div
                              className="
                              font-medium
                            "
                              style={{
                                color: 'var(--text)',
                              }}
                            >
                              {contact.fullName || 'Không có tên'}
                            </div>

                            <div
                              className="text-xs"
                              style={{
                                color: 'var(--text-muted)',
                              }}
                            >
                              {contact.email || '—'}

                              {' · '}

                              {contact.company || '—'}
                            </div>

                            <div
                              className="mt-0.5 text-xs"
                              style={{
                                color: 'var(--text-muted)',
                              }}
                            >
                              {contact.phoneNumber || '—'}
                            </div>
                          </td>

                          {/* FORM CODE */}

                          <td className="px-5 py-3.5">
                            <div
                              className="
                              max-w-xs truncate
                              font-medium
                            "
                              title={contact.formCode}
                              style={{
                                color: 'var(--text-secondary)',
                              }}
                            >
                              {contact.formCode || '—'}
                            </div>

                            <div
                              className="
                              mt-1 max-w-xs
                              truncate text-xs
                            "
                              title={contact.message}
                              style={{
                                color: 'var(--text-muted)',
                              }}
                            >
                              {contact.message || '—'}
                            </div>
                          </td>

                          {/* STATUS */}

                          <td className="px-5 py-3.5">
                            <span
                              className={`
                              inline-flex
                              items-center
                              gap-1.5
                              whitespace-nowrap
                              rounded-full
                              px-2.5 py-1
                              text-xs
                              font-medium
                              ${config.className}
                            `}
                            >
                              <StatusIcon size={12} />

                              {config.label}
                            </span>
                          </td>

                          {/* DATE */}

                          <td className="px-5 py-3.5">
                            <div
                              className="
                              flex items-center
                              gap-1.5
                              whitespace-nowrap
                              text-xs
                            "
                              style={{
                                color: 'var(--text-muted)',
                              }}
                            >
                              <Clock size={11} />

                              {formatDate(contact.createdAt)}
                            </div>
                          </td>

                          {/* ACTIONS */}

                          <td className="px-5 py-3.5">
                            <div
                              className="
                              flex items-center
                              justify-end gap-1
                            "
                            >
                              <button
                                type="button"
                                onClick={() => handleView(contact)}
                                className="
                                rounded-lg p-1.5
                                transition-colors
                                hover:bg-[var(--hover)]
                              "
                                style={{
                                  backgroundColor: 'var(--info-light)',
                                  borderColor: 'var(--border)',
                                }}
                                title="Xem chi tiết"
                              >
                                <Eye size={14} />
                              </button>

                              <button
                                type="button"
                                disabled={actionLoading}
                                onClick={() => handleToggleReplyStatus(contact)}
                                className="rounded-lg p-1.5 transition-colors hover:bg-[var(--hover)] disabled:opacity-50"
                                style={{
                                  background:
                                    status === 'replied'
                                      ? 'var(--surface-secondary)'
                                      : 'var(--success-light)',
                                  color:
                                    status === 'replied'
                                      ? 'var(--text-secondary)'
                                      : 'var(--success)',
                                }}
                                title={
                                  status === 'replied'
                                    ? 'Chuyển về chưa phản hồi'
                                    : 'Đánh dấu đã phản hồi'
                                }
                              >
                                <Reply size={14} />
                              </button>

                              <button
                                type="button"
                                onClick={() => setDeleteContact(contact)}
                                className="
                                rounded-lg p-1.5
                                transition-colors
                                hover:bg-[var(--hover)]
                              "
                                style={{
                                  backgroundColor: 'var(--error-light)',
                                  borderColor: 'var(--border)',
                                }}
                                title="Xóa biểu mẫu"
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
                        className="
                      px-5 py-12
                      text-center
                    "
                      >
                        <div
                          style={{
                            color: 'var(--text-muted)',
                          }}
                        >
                          Không tìm thấy biểu mẫu nào.
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* =================================================
            PAGINATION
        ================================================== */}

            {!loading && totalElements > 0 && (
              <div
                className="
                flex flex-col gap-3
                border-t px-5 py-3
                md:flex-row md:items-center md:justify-between
              "
                style={{
                  borderColor: 'var(--border)',
                  background: 'var(--surface-secondary)',
                }}
              >
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <span
                    className="text-xs"
                    style={{
                      color: 'var(--text-muted)',
                    }}
                  >
                    Trang {page} / {totalPages}
                    {' · '}
                    {totalElements} biểu mẫu
                  </span>

                  <label
                    className="flex items-center gap-2 text-xs"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Hiển thị
                    <select
                      value={pageSize}
                      onChange={(event) => handlePageSizeChange(event.target.value)}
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
                    className="
                    rounded-lg border
                    px-3 py-1.5
                    text-xs
                    disabled:cursor-not-allowed
                    disabled:opacity-40
                  "
                    style={{
                      borderColor: 'var(--border)',
                      color: 'var(--text-secondary)',
                    }}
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
                    <label htmlFor="contact-page-number" className="text-xs">
                      Trang
                    </label>
                    <input
                      id="contact-page-number"
                      type="number"
                      min={1}
                      max={totalPages}
                      value={pageInput}
                      onChange={(event) => setPageInput(event.target.value)}
                      onBlur={() => {
                        const requestedPage = Number(pageInput);
                        if (!pageInput.trim() || !Number.isInteger(requestedPage)) {
                          setPageInput(String(page));
                          return;
                        }
                        setPageInput(String(Math.min(totalPages, Math.max(1, requestedPage))));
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
                      className="
                        rounded-lg border
                        px-3 py-1.5
                        text-xs
                      "
                      style={{
                        borderColor: 'var(--border)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      Đi
                    </button>
                  </form>

                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
                    className="
                    rounded-lg border
                    px-3 py-1.5
                    text-xs
                    disabled:cursor-not-allowed
                    disabled:opacity-40
                  "
                    style={{
                      borderColor: 'var(--border)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    Sau
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      ) : (
        <section>
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold" style={{ color: 'var(--text)' }}>
                Danh mục biểu mẫu
              </h2>
              <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                Quản lý các lựa chọn dịch vụ trên form liên hệ.
              </p>
            </div>
            <button
              type="button"
              onClick={openCreateCategory}
              className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
              style={{ background: 'var(--primary)', color: 'var(--primary-foreground)' }}
            >
              <Plus size={16} />
              Thêm danh mục
            </button>
          </div>

          {categoriesError && (
            <div
              className="mb-4 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm"
              style={{
                background: 'var(--error-light)',
                borderColor: 'var(--error)',
                color: 'var(--error)',
              }}
            >
              <AlertCircle size={16} />
              <span>{categoriesError}</span>
              <button
                type="button"
                onClick={fetchCategories}
                className="ml-auto rounded-lg px-3 py-1.5 text-xs font-semibold"
                style={{ background: 'var(--surface)', color: 'var(--text)' }}
              >
                Thử lại
              </button>
            </div>
          )}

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
                    {['ID', 'Tên danh mục', 'Ngày tạo', 'Ngày cập nhật', 'Hành động'].map(
                      (heading) => (
                        <th
                          key={heading}
                          className={`px-5 py-3 text-xs font-semibold uppercase tracking-wide ${heading === 'Hành động' ? 'text-right' : 'text-left'}`}
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {heading}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody>
                  {categoriesLoading ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-5 py-12 text-center"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <Loader2 className="mx-auto mb-2 animate-spin" size={22} />
                        Đang tải danh mục...
                      </td>
                    </tr>
                  ) : categories.length ? (
                    categories.map((category) => (
                      <tr
                        key={category.formCategoryId}
                        className="border-t"
                        style={{ borderColor: 'var(--border)' }}
                      >
                        <td className="px-5 py-3.5" style={{ color: 'var(--text-muted)' }}>
                          {category.formCategoryId}
                        </td>
                        <td className="px-5 py-3.5 font-medium" style={{ color: 'var(--text)' }}>
                          {category.categoryName}
                        </td>
                        <td
                          className="px-5 py-3.5 text-xs"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {formatDate(category.createdAt ?? undefined)}
                        </td>
                        <td
                          className="px-5 py-3.5 text-xs"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {formatDate(category.updatedAt ?? undefined)}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openEditCategory(category)}
                              className="flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
                              style={{
                                borderColor: 'var(--border)',
                                color: 'var(--text-secondary)',
                              }}
                            >
                              <Pencil size={13} />
                              Sửa
                            </button>
                            <button
                              type="button"
                              onClick={() => setCategoryToDelete(category)}
                              className="flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
                              style={{ borderColor: 'var(--error)', color: 'var(--error)' }}
                            >
                              <Trash2 size={13} />
                              Xóa
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-5 py-12 text-center"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Chưa có danh mục biểu mẫu.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* =================================================
          VIEW DETAIL MODAL
      ================================================== */}

      {viewContact && (
        <div
          className="
            fixed inset-0 z-50
            flex items-center
            justify-center
            bg-black/40 p-4
            backdrop-blur-sm
          "
          onClick={() => setViewContact(null)}
        >
          <div
            className="
              w-full max-w-xl
              overflow-hidden
              rounded-2xl
              shadow-2xl
            "
            style={{
              background: 'var(--surface)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* HEADER */}

            <div
              className="
                flex items-center
                justify-between
                border-b px-6 py-4
              "
              style={{
                borderColor: 'var(--border)',
              }}
            >
              <div>
                <h3
                  className="
                    font-display text-lg
                    font-bold
                  "
                  style={{
                    color: 'var(--text)',
                  }}
                >
                  Chi tiết biểu mẫu
                </h3>

                <p
                  className="mt-0.5 text-xs"
                  style={{
                    color: 'var(--text-muted)',
                  }}
                >
                  {viewContact.formCode}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setViewContact(null)}
                className="rounded-lg p-1.5"
                style={{
                  color: 'var(--text-muted)',
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* BODY */}

            <div className="space-y-5 p-6">
              {detailLoading ? (
                <div
                  className="
                    flex items-center
                    justify-center
                    py-10
                  "
                >
                  <Loader2
                    size={24}
                    className="animate-spin"
                    style={{
                      color: 'var(--primary)',
                    }}
                  />
                </div>
              ) : (
                <>
                  <div
                    className="
                      grid grid-cols-1
                      gap-4 rounded-xl
                      border p-4
                      sm:grid-cols-2
                    "
                    style={{
                      background: 'var(--surface-secondary)',
                      borderColor: 'var(--border)',
                    }}
                  >
                    <DetailField label="Họ tên" value={viewContact.fullName || '—'} />

                    <DetailField label="Email" value={viewContact.email || '—'} />

                    <DetailField label="Số điện thoại" value={viewContact.phoneNumber || '—'} />

                    <DetailField label="Công ty" value={viewContact.company || '—'} />

                    <DetailField label="Mã biểu mẫu" value={viewContact.formCode || '—'} />

                    <DetailField label="Thời gian gửi" value={formatDate(viewContact.createdAt)} />
                  </div>

                  <div>
                    <span
                      className="
                        mb-1 block text-xs
                        font-medium
                      "
                      style={{
                        color: 'var(--text-muted)',
                      }}
                    >
                      Nội dung
                    </span>

                    <div
                      className="
                        whitespace-pre-wrap
                        rounded-xl border
                        p-4 text-sm
                        leading-relaxed
                      "
                      style={{
                        background: 'var(--surface)',
                        color: 'var(--text-secondary)',
                        borderColor: 'var(--border)',
                      }}
                    >
                      {viewContact.message || '—'}
                    </div>
                  </div>

                  {viewContact.replyMessage && (
                    <div>
                      <span
                        className="
                          mb-1 block text-xs
                          font-medium
                        "
                        style={{
                          color: 'var(--text-muted)',
                        }}
                      >
                        Nội dung phản hồi
                      </span>

                      <div
                        className="
                          whitespace-pre-wrap
                          rounded-xl border
                          p-4 text-sm
                          leading-relaxed
                        "
                        style={{
                          background: 'var(--success-light)',
                          color: 'var(--text-secondary)',
                          borderColor: 'var(--border)',
                        }}
                      >
                        {viewContact.replyMessage}
                      </div>
                    </div>
                  )}

                  {viewContact.replyImageUrl && (
                    <div>
                      <span
                        className="mb-1 block text-xs font-medium"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Ảnh minh chứng phản hồi
                      </span>
                      <a href={viewContact.replyImageUrl} target="_blank" rel="noreferrer">
                        <img
                          src={viewContact.replyImageUrl}
                          alt="Ảnh minh chứng phản hồi"
                          className="max-h-72 w-auto max-w-full rounded-xl border object-contain"
                          style={{ borderColor: 'var(--border)' }}
                        />
                      </a>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* FOOTER */}

            <div
              className="
                flex items-center
                justify-end gap-3
                border-t px-6 py-4
              "
              style={{
                background: 'var(--surface-secondary)',
                borderColor: 'var(--border)',
              }}
            >
              <button
                type="button"
                onClick={() => setViewContact(null)}
                className="
                  rounded-xl border
                  px-4 py-2 text-sm
                "
                style={{
                  borderColor: 'var(--border)',
                  color: 'var(--text-secondary)',
                }}
              >
                Đóng
              </button>

              <button
                type="button"
                disabled={actionLoading}
                onClick={() => handleToggleReplyStatus(viewContact)}
                className="flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-50"
                style={{
                  background:
                    getStatus(viewContact) === 'replied'
                      ? 'var(--surface-secondary)'
                      : 'var(--success)',
                  color:
                    getStatus(viewContact) === 'replied'
                      ? 'var(--text-secondary)'
                      : 'var(--primary-foreground)',
                }}
              >
                <Reply size={14} />
                {getStatus(viewContact) === 'replied' ? 'Chưa phản hồi' : 'Đã phản hồi'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================
          REPLY MODAL
      ================================================== */}

      {replyContact && (
        <div
          className="
            fixed inset-0 z-50
            flex items-center
            justify-center
            bg-black/40 p-4
            backdrop-blur-sm
          "
          onClick={() => !actionLoading && handleCloseReply()}
        >
          <div
            className="
              w-full max-w-xl
              overflow-hidden
              rounded-2xl
              shadow-2xl
            "
            style={{
              background: 'var(--surface)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="
                flex items-center
                justify-between
                border-b px-6 py-4
              "
              style={{
                background: 'var(--success-light)',
                borderColor: 'var(--border)',
              }}
            >
              <div>
                <h3
                  className="
                    flex items-center
                    gap-2 font-display
                    text-lg font-bold
                  "
                  style={{
                    color: 'var(--text)',
                  }}
                >
                  <CheckCircle
                    size={18}
                    style={{
                      color: 'var(--success)',
                    }}
                  />
                  Xác nhận đã phản hồi
                </h3>

                <p
                  className="
                    mt-0.5 text-xs
                  "
                  style={{
                    color: 'var(--text-secondary)',
                  }}
                >
                  Xác nhận đã xử lý biểu mẫu {replyContact.formCode || ''}.
                </p>
              </div>

              <button
                type="button"
                disabled={actionLoading}
                onClick={handleCloseReply}
                className="rounded-lg p-1.5"
                style={{
                  color: 'var(--text-muted)',
                }}
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4 p-6">
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Biểu mẫu từ <strong>{replyContact.fullName || 'khách hàng'}</strong> sẽ được đánh
                dấu đã phản hồi. Bạn có thể đính kèm ảnh minh chứng (không bắt buộc).
              </p>

              <label
                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-5 text-sm font-medium"
                style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
              >
                <ImagePlus size={18} />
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
                    className="max-h-64 max-w-full rounded-xl border object-contain"
                    style={{ borderColor: 'var(--border)' }}
                  />
                  <span
                    className="max-w-sm truncate text-xs"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {replyImage.name}
                  </span>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={clearReplyImage}
                    className="absolute right-2 top-2 rounded-full p-1.5"
                    style={{ background: 'var(--surface)', color: 'var(--error)' }}
                    aria-label="Xóa ảnh đã chọn"
                    title="Xóa ảnh đã chọn"
                  >
                    <X size={15} />
                  </button>
                </div>
              )}
            </div>

            <div
              className="
                flex items-center
                justify-end gap-3
                border-t px-6 py-4
              "
              style={{
                borderColor: 'var(--border)',
              }}
            >
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => {
                  handleCloseReply();
                }}
                className="
                  rounded-xl border
                  px-4 py-2.5
                  text-sm font-medium
                "
                style={{
                  borderColor: 'var(--border)',
                  color: 'var(--text-secondary)',
                }}
              >
                Hủy
              </button>

              <button
                type="button"
                disabled={actionLoading}
                onClick={handleConfirmReplied}
                className="
                  flex items-center
                  gap-1.5 rounded-xl
                  px-5 py-2.5
                  text-sm font-semibold
                  disabled:opacity-50
                "
                style={{
                  background: 'var(--success)',
                  color: 'var(--primary-foreground)',
                }}
              >
                {actionLoading ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <CheckCircle size={14} />
                )}

                {actionLoading ? 'Đang cập nhật...' : 'Xác nhận đã phản hồi'}
              </button>
            </div>
          </div>
        </div>
      )}

      {categoryModal && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
          onClick={() => !actionLoading && setCategoryModal(null)}
        >
          <form
            onSubmit={handleSaveCategory}
            className="w-full max-w-md overflow-hidden rounded-2xl shadow-2xl"
            style={{ background: 'var(--surface)' }}
            onClick={(event) => event.stopPropagation()}
          >
            <div
              className="flex items-center justify-between border-b px-6 py-4"
              style={{ borderColor: 'var(--border)' }}
            >
              <h3 className="font-display text-lg font-bold" style={{ color: 'var(--text)' }}>
                {categoryModal.mode === 'edit' ? 'Sửa danh mục' : 'Thêm danh mục'}
              </h3>
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => setCategoryModal(null)}
                className="rounded-lg p-1.5"
                style={{ color: 'var(--text-muted)' }}
                aria-label="Đóng"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-6">
              <label
                htmlFor="form-category-name"
                className="mb-1.5 block text-sm font-medium"
                style={{ color: 'var(--text-secondary)' }}
              >
                Tên danh mục <span style={{ color: 'var(--error)' }}>*</span>
              </label>
              <input
                id="form-category-name"
                autoFocus
                required
                maxLength={255}
                value={categoryName}
                onChange={(event) => setCategoryName(event.target.value)}
                disabled={actionLoading}
                className="w-full rounded-xl border px-4 py-2.5 text-sm outline-none focus:border-[var(--primary)]"
                style={{
                  background: 'var(--surface)',
                  borderColor: 'var(--border)',
                  color: 'var(--text)',
                }}
              />
            </div>
            <div
              className="flex justify-end gap-3 border-t px-6 py-4"
              style={{ borderColor: 'var(--border)' }}
            >
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => setCategoryModal(null)}
                className="rounded-xl border px-4 py-2 text-sm font-medium"
                style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={actionLoading || !categoryName.trim()}
                className="flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-50"
                style={{ background: 'var(--primary)', color: 'var(--primary-foreground)' }}
              >
                {actionLoading && <Loader2 size={14} className="animate-spin" />}
                {categoryModal.mode === 'edit' ? 'Lưu thay đổi' : 'Thêm danh mục'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={categoryToDelete !== null}
        onClose={() => setCategoryToDelete(null)}
        onConfirm={handleDeleteCategory}
        title="Xóa danh mục?"
        message={
          categoryToDelete
            ? `Xóa danh mục “${categoryToDelete.categoryName}”? Không thể xóa nếu danh mục đang được biểu mẫu liên hệ sử dụng.`
            : ''
        }
        confirmText={actionLoading ? 'Đang xóa...' : 'Đồng ý'}
        cancelText="Hủy bỏ"
        danger
        loading={actionLoading}
      />

      <ConfirmDialog
        open={deleteContact !== null}
        onClose={() => setDeleteContact(null)}
        onConfirm={handleDelete}
        title="Xóa biểu mẫu?"
        message={
          deleteContact
            ? `Bạn có chắc chắn muốn xóa biểu mẫu từ ${deleteContact.fullName || 'người dùng này'} không? Thao tác này không thể hoàn tác.`
            : ''
        }
        confirmText={actionLoading ? 'Đang xóa...' : 'Đồng ý'}
        cancelText="Hủy bỏ"
        danger
        loading={actionLoading}
      />
      <ConfirmDialog
        open={unreplyContact !== null}
        onClose={() => setUnreplyContact(null)}
        onConfirm={handleConfirmUnreply}
        title="Chuyển về chưa phản hồi?"
        message={
          unreplyContact
            ? `Bạn có chắc muốn chuyển biểu mẫu của ${unreplyContact.fullName || 'người dùng này'} về trạng thái chưa phản hồi không?`
            : ''
        }
        confirmText={actionLoading ? 'Đang cập nhật...' : 'Đồng ý'}
        danger
        cancelText="Hủy bỏ"
        loading={actionLoading}
      />
    </div>
  );
}

/* =========================================================
   DETAIL FIELD
========================================================= */

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span
        className="
          mb-1 block text-xs
          font-medium
        "
        style={{
          color: 'var(--text-muted)',
        }}
      >
        {label}
      </span>

      <p
        className="font-medium"
        style={{
          color: 'var(--text)',
        }}
      >
        {value}
      </p>
    </div>
  );
}
