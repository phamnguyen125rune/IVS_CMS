'use client';

import { useMemo, useState } from 'react';

import MediaHeader from './components/MediaHeader';
import MediaUploadZone from './components/MediaUploadZone';
import MediaToolbar, { MediaFilter } from './components/MediaToolbar';
import MediaGrid from './components/MediaGrid';
import MediaList from './components/MediaList';
import MediaPreview from './components/preview/MediaPreview';

import { useMedia } from './hooks/useMedia';
import { Media, ViewMode } from '@/types/media.type';
import { ConfirmDialog } from '@/components/ui';

import '@/features/admin/media/styles/MediaPage.css';

export default function MediaPage() {
  const {
    mediaList,
    search,
    loading,
    uploading,
    deleting,
    page,
    pageSize,
    total,
    totalPages,
    pendingDeleteCount,
    uploadFiles,
    deleteMedia,
    deleteMultipleMedia,
    confirmDelete,
    cancelDelete,
    downloadMultipleMedia,
    searchAndFilter,
    changePage,
    changePageSize,
  } = useMedia();

  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [fileFilter, setFileFilter] = useState<MediaFilter>('all');
  const [previewFile, setPreviewFile] = useState<Media | null>(null);

  const groupedMedia = useMemo(() => {
    const groups: Record<string, Media[]> = {};

    mediaList.forEach((item) => {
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
  }, [mediaList]);

  const handleDownload = (item: Media) => {
    const link = document.createElement('a');

    link.href = `/api/v1/media/${item.mediaId}/download`;
    link.download = item.fileName;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSearch = (value: string) => {
    searchAndFilter(value, fileFilter);
  };

  const handleFilterChange = (value: MediaFilter) => {
    setFileFilter(value);
    searchAndFilter(search, value);
  };

  return (
    <div className="media-page">
      <MediaHeader count={total} />

      <MediaUploadZone uploading={uploading} onUpload={uploadFiles} />

      <MediaToolbar
        search={search}
        viewMode={viewMode}
        fileFilter={fileFilter}
        onSearch={handleSearch}
        onFilterChange={handleFilterChange}
        onViewModeChange={setViewMode}
      />

      {loading ? (
        <div className="media-page__status">Đang tải dữ liệu...</div>
      ) : mediaList.length === 0 ? (
        <div className="media-page__status media-page__status--empty">Không có file nào</div>
      ) : viewMode === 'grid' ? (
        <MediaGrid
          groups={groupedMedia}
          page={page}
          pageSize={pageSize}
          total={total}
          totalPages={totalPages}
          onPageChange={changePage}
          onPageSizeChange={changePageSize}
          paginationDisabled={loading}
          onPreview={setPreviewFile}
          onDownload={handleDownload}
          onDelete={deleteMedia}
        />
      ) : (
        <MediaList
          mediaList={mediaList}
          page={page}
          pageSize={pageSize}
          total={total}
          totalPages={totalPages}
          onPageChange={changePage}
          onPageSizeChange={changePageSize}
          paginationDisabled={loading}
          onPreview={setPreviewFile}
          onDownload={handleDownload}
          onDelete={deleteMedia}
          onDeleteMultiple={deleteMultipleMedia}
          onDownloadMultiple={downloadMultipleMedia}
        />
      )}

      {previewFile && (
        <MediaPreview
          file={previewFile}
          onClose={() => setPreviewFile(null)}
          onDownload={handleDownload}
        />
      )}

      <ConfirmDialog
        open={pendingDeleteCount > 0}
        onClose={cancelDelete}
        onConfirm={confirmDelete}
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
      />
    </div>
  );
}
