/* eslint-disable @next/next/no-img-element */
'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Download } from 'lucide-react';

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
import { ConfirmDialog, Skeleton, SkeletonGroup, useToast } from '@/components/ui';
import type { Media, ViewMode } from '@/types/media.type';

import MediaGrid from './components/MediaGrid';
import MediaUploadZone from './components/MediaUploadZone';
import MediaPreview from './components/preview/MediaPreview';
import { useMedia } from './hooks/useMedia';
import { MAX_MEDIA_FILE_SIZE_MB } from './media.constants';
import { getFileName, getFileTypeLabel, isImage } from './utils/media-file';
import { formatDate, formatFileSize } from './utils/media-format';

function createEmptyFilters() {
  const { fromDate, toDate } = getDefaultDateRange();
  return {
    keyword: '',
    fileType: 'all',
    minSize: '',
    maxSize: '',
    fromDate,
    toDate,
  };
}

const FILE_TYPE_OPTIONS = [
  { value: 'all', label: 'Tất cả loại file' },
  { value: 'image', label: 'Hình ảnh' },
  { value: 'gif', label: 'GIF' },
  { value: 'video', label: 'Video' },
];

export default function MediaPage() {
  const toast = useToast();
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const {
    mediaList,
    loading,
    uploading,
    deleting,
    pendingDeleteCount,
    uploadFiles,
    deleteMedia,
    deleteMultipleMedia,
    confirmDelete,
    cancelDelete,
    downloadMultipleMedia,
    searchAndFilter,
  } = useMedia();

  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [filterValues, setFilterValues] = useState<Record<string, string>>(createEmptyFilters);
  const [appliedFilters, setAppliedFilters] = useState(() => {
    const initial = createEmptyFilters();
    return {
      fromDate: initial.fromDate,
      toDate: initial.toDate,
      minSize: '',
      maxSize: '',
    };
  });
  const [searchCollapsed, setSearchCollapsed] = useState(true);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [previewFile, setPreviewFile] = useState<Media | null>(null);

  const filteredMedia = useMemo(() => {
    const { fromDate, toDate, minSize, maxSize } = appliedFilters;
    const minBytes = minSize.trim() ? Number(minSize) * 1024 * 1024 : null;
    const maxBytes = maxSize.trim() ? Number(maxSize) * 1024 * 1024 : null;
    if (!fromDate && !toDate && minBytes === null && maxBytes === null) return mediaList;

    return mediaList.filter((item) => {
      const uploadedDate = item.uploadedAt ? item.uploadedAt.slice(0, 10) : '';
      if (fromDate && (!uploadedDate || uploadedDate < fromDate)) return false;
      if (toDate && (!uploadedDate || uploadedDate > toDate)) return false;
      const sizeBytes = item.fileSize ?? 0;
      if (minBytes !== null && sizeBytes < minBytes) return false;
      if (maxBytes !== null && sizeBytes > maxBytes) return false;
      return true;
    });
  }, [mediaList, appliedFilters]);

  useAdminPageHeader({
    title: 'Quản lý Media',
    description: `${filteredMedia.length.toLocaleString('vi-VN')} tệp`,
  });

  const totalPages = Math.max(1, Math.ceil(filteredMedia.length / pageSize));
  const paginatedMedia = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredMedia.slice(start, start + pageSize);
  }, [filteredMedia, page, pageSize]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const visibleIds = new Set(paginatedMedia.map((item) => item.mediaId));
  const validSelectedIds = selectedIds.filter((id) => visibleIds.has(id));
  const selectedItems = paginatedMedia.filter((item) => validSelectedIds.includes(item.mediaId));

  const groupedMedia = useMemo(() => {
    const groups: Record<string, Media[]> = {};

    filteredMedia.forEach((item) => {
      const key = item.uploadedAt
        ? new Date(item.uploadedAt).toLocaleDateString('vi-VN', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
          })
        : 'Không xác định';

      if (!groups[key]) {
        groups[key] = [];
      }

      groups[key].push(item);
    });

    return Object.entries(groups);
  }, [filteredMedia]);

  const handleDownload = (item: Media) => {
    const link = document.createElement('a');
    link.href = `/api/v1/media/${item.mediaId}/download`;
    link.download = item.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  function clearSelection() {
    setSelectedIds([]);
  }

  function handleViewModeChange(nextMode: string) {
    clearSelection();
    setViewMode(nextMode as ViewMode);
  }

  function handleUpdateFilter(name: string, value: string) {
    setFilterValues((current) => ({ ...current, [name]: value }));
  }

  function handleSearch() {
    clearSelection();
    setAppliedFilters({
      fromDate: filterValues.fromDate || '',
      toDate: filterValues.toDate || '',
      minSize: filterValues.minSize || '',
      maxSize: filterValues.maxSize || '',
    });
    setPage(1);
    void searchAndFilter(filterValues.keyword.trim(), filterValues.fileType || 'all');
  }

  function handleReset() {
    const nextFilters = createEmptyFilters();
    clearSelection();
    setFilterValues(nextFilters);
    setAppliedFilters({
      fromDate: nextFilters.fromDate,
      toDate: nextFilters.toDate,
      minSize: '',
      maxSize: '',
    });
    setPage(1);
    void searchAndFilter('', 'all');
  }

  function togglePageSelection(checked: boolean) {
    setSelectedIds(checked ? paginatedMedia.map((item) => item.mediaId) : []);
  }

  function handleDownloadSelected() {
    if (viewMode !== 'list') {
      toast.warning('Vui lòng chuyển sang tab Danh sách để chọn tệp tải xuống.');
      return;
    }
    if (validSelectedIds.length === 0) {
      toast.warning('Vui lòng chọn ít nhất một tệp để tải xuống.');
      return;
    }
    downloadMultipleMedia(validSelectedIds);
  }

  async function handleConfirmDelete() {
    const deleted = await confirmDelete();
    if (deleted) {
      setPreviewFile(null);
      clearSelection();
    }
  }

  const columns: ListDataGridColumn<Media>[] = [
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
      key: 'preview',
      header: 'FILE',
      align: 'center',
      className: 'w-24',
      render: (item) => (
        <div className="mx-auto flex h-12 w-12 items-center justify-center overflow-hidden rounded-lg bg-surface-tertiary">
          {isImage(item) ? (
            <img
              src={`/api/v1/media/${item.mediaId}/view`}
              alt={getFileName(item)}
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="text-xs font-medium uppercase text-text-muted">
              {getFileTypeLabel(item)}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'name',
      header: 'TÊN TỆP',
      align: 'left',
      className: 'min-w-[240px]',
      render: (item) => (
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="min-w-0 truncate font-medium text-text-secondary"
            title={getFileName(item)}
          >
            {getFileName(item)}
          </span>
          <span className="shrink-0 text-xs uppercase text-text-muted">
            {getFileTypeLabel(item)}
          </span>
        </div>
      ),
    },
    {
      key: 'size',
      header: 'KÍCH THƯỚC',
      align: 'center',
      className: 'w-32',
      nowrap: true,
      render: (item) => <span className="text-text-muted">{formatFileSize(item.fileSize)}</span>,
    },
    {
      key: 'uploadedAt',
      header: 'NGÀY TẢI',
      align: 'center',
      className: 'w-44',
      nowrap: true,
      render: (item) => <span className="text-text-muted">{formatDate(item.uploadedAt)}</span>,
    },
  ];

  const filterFields: ListSearchField[] = [
    {
      name: 'keyword',
      label: 'Tên tệp',
      type: 'text',
      placeholder: 'Tìm kiếm tệp...',
    },
    {
      name: 'fileType',
      label: 'Loại tệp',
      type: 'select',
      options: FILE_TYPE_OPTIONS,
    },
    {
      name: 'minSize',
      label: `Kích thước từ (MB, 0–${MAX_MEDIA_FILE_SIZE_MB})`,
      type: 'number',
      min: 0,
      max: MAX_MEDIA_FILE_SIZE_MB,
      step: 'any',
      placeholder: '0',
    },
    {
      name: 'maxSize',
      label: `Kích thước đến (MB, 0–${MAX_MEDIA_FILE_SIZE_MB})`,
      type: 'number',
      min: 0,
      max: MAX_MEDIA_FILE_SIZE_MB,
      step: 'any',
      placeholder: String(MAX_MEDIA_FILE_SIZE_MB),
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

  const extraActions: ListExtraAction[] = [
    {
      key: 'download',
      label: 'Tải xuống',
      icon: Download,
      onClick: handleDownloadSelected,
      variant: 'primary',
      style: LIST_BUTTON_STYLES.info,
    },
  ];

  return (
    <ListPage>
      <div className="flex w-full justify-end">
        <ListActionBar
          selectedCount={viewMode === 'list' ? validSelectedIds.length : 0}
          busy={uploading || deleting}
          onCreate={viewMode === 'list' ? () => uploadInputRef.current?.click() : undefined}
          onView={() => setPreviewFile(selectedItems[0])}
          onDelete={() => void deleteMultipleMedia(validSelectedIds)}
          canCreate={viewMode === 'list'}
          canView={viewMode === 'list' && selectedItems.length === 1}
          canDelete={viewMode === 'list' && validSelectedIds.length > 0}
          extraActions={extraActions}
        />
      </div>

      <ListSearchFilters
        fields={filterFields}
        values={filterValues}
        tabs={
          <ListTabs
            label="Chế độ xem media"
            activeTab={viewMode}
            onChange={handleViewModeChange}
            tabs={[
              { key: 'grid', label: 'Dạng lưới' },
              { key: 'list', label: 'Danh sách' },
            ]}
          />
        }
        onChange={handleUpdateFilter}
        onSearch={handleSearch}
        onReset={handleReset}
        collapsed={searchCollapsed}
        onToggleCollapsed={() => setSearchCollapsed((collapsed) => !collapsed)}
        compactFieldName="keyword"
        compactPlaceholder="Tìm kiếm tệp..."
      />

      {viewMode === 'grid' ? (
        <MediaUploadZone uploading={uploading} onUpload={uploadFiles} inputRef={uploadInputRef} />
      ) : (
        <input
          ref={uploadInputRef}
          type="file"
          multiple
          accept="*/*"
          className="hidden"
          onChange={(event) => {
            if (event.target.files) {
              uploadFiles(Array.from(event.target.files));
              event.target.value = '';
            }
          }}
        />
      )}

      {viewMode === 'grid' ? (
        loading ? (
          <MediaGridSkeleton />
        ) : filteredMedia.length === 0 ? (
          <div className="rounded-lg border border-border bg-surface p-12 text-center text-sm text-text-muted">
            Không có file nào
          </div>
        ) : (
          <MediaGrid
            groups={groupedMedia}
            onPreview={setPreviewFile}
            onDownload={handleDownload}
            onDelete={deleteMedia}
          />
        )
      ) : (
        <>
          <ListDataGrid
            rows={paginatedMedia}
            columns={columns}
            rowKey={(item) => item.mediaId}
            loading={loading}
            emptyText="Không có file nào"
            startIndex={(page - 1) * pageSize}
            selectedRowKeys={validSelectedIds}
            minWidth="760px"
            onToggleRow={(mediaId) => {
              const id = Number(mediaId);
              setSelectedIds((current) => {
                const active = current.filter((item) => visibleIds.has(item));
                return active.includes(id) ? active.filter((item) => item !== id) : [...active, id];
              });
            }}
            onTogglePage={togglePageSelection}
          />

          <ListPagination
            totalItems={filteredMedia.length}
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
      )}

      {previewFile && (
        <MediaPreview
          file={previewFile}
          busy={deleting}
          onClose={() => setPreviewFile(null)}
          onDownload={handleDownload}
          onDelete={(file) => void deleteMedia(file.mediaId)}
        />
      )}

      <ConfirmDialog
        open={pendingDeleteCount > 0}
        onClose={cancelDelete}
        onConfirm={handleConfirmDelete}
        title={pendingDeleteCount === 1 ? 'Xóa file?' : 'Xóa các file đã chọn?'}
        message={
          pendingDeleteCount === 1
            ? 'Bạn có chắc muốn xóa file này?'
            : `Bạn có chắc muốn xóa ${pendingDeleteCount} file đã chọn?`
        }
        confirmText={deleting ? 'Đang xóa...' : 'Đồng ý'}
        cancelText="Hủy bỏ"
        danger
        loading={deleting}
        buttonSize="compact"
        cancelButtonStyle={LIST_BUTTON_STYLES.secondary}
        confirmButtonStyle={LIST_BUTTON_STYLES.danger}
      />
    </ListPage>
  );
}

function MediaGridSkeleton() {
  return (
    <SkeletonGroup label="Đang tải danh sách media...">
      <Skeleton className="mb-3 h-5 w-28 rounded-md" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
        {Array.from({ length: 10 }, (_, index) => (
          <div
            key={index}
            className="overflow-hidden rounded-xl border border-border bg-surface p-2"
            aria-hidden="true"
          >
            <Skeleton variant="block" className="aspect-square w-full" />
            <Skeleton className="mt-2 h-4 w-3/4" />
            <Skeleton className="mt-1 h-3 w-1/2" />
          </div>
        ))}
      </div>
    </SkeletonGroup>
  );
}
