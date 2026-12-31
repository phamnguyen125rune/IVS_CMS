'use client';

import { useState } from 'react';
import { ExternalLink, EyeOff, Globe, Pencil, RotateCcw, Save, Send, X } from 'lucide-react';

import {
  LIST_BUTTON_STYLES,
  ListActionBar,
  type ListExtraAction,
} from '@/components/admin/list-management';
import { Skeleton, SkeletonGroup, Textarea, useToast } from '@/components/ui';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { RECRUITMENT_CATEGORY_ID } from '@/config/post-sections';
import { postService } from '@/services/post.service';

import PostContentPanel from './components/PostContentPanel';
import PostEditorHeader from './components/PostEditorHeader';
import PostMediaLibraryModal from './components/PostMediaLibraryModal';
import PostSeoPanel from './components/PostSeoPanel';
import PostSidebar from './components/PostSidebar';
import { usePostEditor } from './hooks/usePostEditor';
import { usePostPermissions } from './hooks/usePostPermissions';
import { POST_STATUS_CONFIG } from './post.constants';

type DetailActionKey = 'withdraw' | 'publish' | 'unpublish' | 'delete';

export default function PostEditor() {
  const editor = usePostEditor();
  const toast = useToast();
  const {
    permissions,
    loading: permissionsLoading,
    error: permissionsError,
  } = usePostPermissions();
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [pendingAction, setPendingAction] = useState<DetailActionKey | null>(null);
  const [editingApproved, setEditingApproved] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionReason, setActionReason] = useState('');
  const [actionReasonError, setActionReasonError] = useState('');

  const currentStatus = editor.postStatus;
  const isApprovedEditable = currentStatus === 'APPROVED' && editingApproved;
  const canEdit =
    !permissionsLoading &&
    !permissionsError &&
    (!editor.readOnly || isApprovedEditable) &&
    (editor.isEditMode ? permissions.update : permissions.create);
  const disabled =
    permissionsLoading ||
    !canEdit ||
    actionBusy ||
    editor.loading ||
    editor.loadingPost ||
    editor.uploadingImage ||
    editor.uploadingContentImage;

  const statusLabel = currentStatus ? POST_STATUS_CONFIG[currentStatus].label : '';

  const openDetailAction = (action: DetailActionKey) => {
    setActionReason('');
    setActionReasonError('');
    setPendingAction(action);
  };

  const handleConfirmDetailAction = async () => {
    if (!pendingAction || !editor.id || actionBusy) return;
    if (pendingAction === 'withdraw' && !actionReason.trim()) {
      setActionReasonError('Vui lòng nhập lý do rút bài.');
      return;
    }

    setActionBusy(true);
    try {
      if (pendingAction === 'delete') {
        await postService.deletePosts([editor.id]);
        toast.success('Đã xóa bài viết.');
        setPendingAction(null);
        editor.navigate('/admin/bai-viet');
        return;
      }

      if (pendingAction === 'withdraw') {
        await postService.changeStatuses([editor.id], 'DRAFT', actionReason.trim());
        toast.success('Đã rút bài viết về Nháp.');
      } else if (pendingAction === 'publish') {
        await postService.changeStatuses([editor.id], 'PUBLISHED');
        toast.success('Đã xuất bản bài viết.');
      } else if (pendingAction === 'unpublish') {
        await postService.changeStatuses([editor.id], 'UNPUBLISHED');
        toast.success('Đã ngừng xuất bản bài viết.');
      }

      setEditingApproved(false);
      await editor.refreshPostMeta();
      setPendingAction(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Không thể thực hiện thao tác.');
    } finally {
      setActionBusy(false);
    }
  };

  const detailActions: ListExtraAction[] = [];
  if (editor.isEditMode && !permissionsLoading && !permissionsError && currentStatus) {
    if (
      canEdit &&
      (currentStatus === 'DRAFT' || currentStatus === 'REJECTED' || currentStatus === 'UNPUBLISHED')
    ) {
      detailActions.push(
        {
          key: 'save-draft',
          label: 'Lưu nháp',
          icon: Save,
          disabled,
          onClick: () => void editor.submit('DRAFT'),
          style: LIST_BUTTON_STYLES.secondary,
        },
        {
          key: 'submit-review',
          label: 'Gửi duyệt',
          icon: Send,
          disabled,
          onClick: () => setConfirmSubmit(true),
          style: LIST_BUTTON_STYLES.primary,
        }
      );
    }

    if (currentStatus === 'PENDING' && permissions.update) {
      detailActions.push({
        key: 'withdraw',
        label: 'Rút bài về Nháp',
        icon: RotateCcw,
        disabled: actionBusy,
        onClick: () => openDetailAction('withdraw'),
        style: LIST_BUTTON_STYLES.warningLight,
      });
    }

    if (currentStatus === 'APPROVED' && permissions.update) {
      if (editingApproved) {
        detailActions.push(
          {
            key: 'save-approved-edit',
            label: 'Lưu chỉnh sửa',
            icon: Save,
            disabled,
            onClick: () => void editor.submit('DRAFT', { staysOnApprovedEdit: true }),
            style: LIST_BUTTON_STYLES.success,
          },
          {
            key: 'cancel-approved-edit',
            label: 'Hủy chỉnh sửa',
            icon: X,
            disabled: actionBusy || editor.loading,
            onClick: () => setEditingApproved(false),
            style: LIST_BUTTON_STYLES.secondary,
          }
        );
      } else {
        detailActions.push(
          {
            key: 'publish',
            label: 'Xuất bản',
            icon: Globe,
            disabled: actionBusy,
            onClick: () => openDetailAction('publish'),
            style: LIST_BUTTON_STYLES.success,
          },
          {
            key: 'withdraw',
            label: 'Rút bài về Nháp',
            icon: RotateCcw,
            disabled: actionBusy,
            onClick: () => openDetailAction('withdraw'),
            style: LIST_BUTTON_STYLES.warningLight,
          },
          {
            key: 'edit-approved',
            label: 'Chỉnh sửa',
            icon: Pencil,
            disabled: actionBusy,
            onClick: () => setEditingApproved(true),
            style: LIST_BUTTON_STYLES.warning,
          }
        );
      }
    }

    if (currentStatus === 'PUBLISHED') {
      if (editor.formData.slug) {
        detailActions.push({
          key: 'open-public',
          label: 'Mở bài viết',
          icon: ExternalLink,
          onClick: () =>
            window.open(`/vi/bai-viet/${editor.formData.slug}`, '_blank', 'noopener,noreferrer'),
          style: LIST_BUTTON_STYLES.info,
        });
      }
      if (permissions.update) {
        detailActions.push({
          key: 'unpublish',
          label: 'Ngừng xuất bản',
          icon: EyeOff,
          disabled: actionBusy,
          onClick: () => openDetailAction('unpublish'),
          style: LIST_BUTTON_STYLES.warning,
        });
      }
    }
  }

  const canDeletePost =
    editor.isEditMode &&
    !permissionsLoading &&
    !permissionsError &&
    permissions.delete &&
    (currentStatus === 'DRAFT' ||
      currentStatus === 'REJECTED' ||
      currentStatus === 'UNPUBLISHED' ||
      currentStatus === 'APPROVED');

  const confirmContent = pendingAction ? getDetailActionConfirmContent(pendingAction) : null;

  return (
    <div className="relative mx-auto max-w-[1400px] p-6 pb-24" style={{ color: 'var(--text)' }}>
      {/* ================= ERROR ================= */}
      {editor.formError && (
        <div
          role="alert"
          className="mb-4 rounded-xl border p-4 text-sm"
          style={{
            background: 'var(--error-light)',
            color: 'var(--error)',
            borderColor: 'var(--error)',
          }}
        >
          {editor.formError}
        </div>
      )}
      {permissionsError && (
        <div
          role="alert"
          className="mb-4 rounded-xl border p-4 text-sm"
          style={{ color: 'var(--error)', borderColor: 'var(--error)' }}
        >
          Không thể xác minh quyền truy cập: {permissionsError}
        </div>
      )}
      {!permissionsLoading && !permissionsError && !canEdit && (
        <div
          role="status"
          className="mb-4 rounded-xl border p-4 text-sm"
          style={{
            background: 'var(--surface)',
            borderColor: 'var(--border)',
            color: 'var(--text-secondary)',
          }}
        >
          {editor.readOnly
            ? `Bài viết hiện ở trạng thái ${statusLabel || editor.postStatus}; chỉ có thể xem chi tiết.`
            : 'Bạn không có quyền chỉnh sửa bài viết này.'}
        </div>
      )}
      {isApprovedEditable && (
        <div
          role="status"
          className="mb-4 rounded-xl border p-4 text-sm"
          style={{
            background: 'var(--warning-light)',
            borderColor: 'var(--warning)',
            color: 'var(--warning)',
          }}
        >
          Bài viết đã duyệt. Khi bấm <strong>Lưu chỉnh sửa</strong>, bài viết sẽ tự động chuyển về
          trạng thái <strong>Chờ duyệt</strong> để kiểm duyệt lại.
        </div>
      )}
      {editor.postStatus === 'REJECTED' && (
        <div
          role="status"
          className="mb-4 rounded-xl border p-4 text-sm"
          style={{
            background: 'var(--error-light)',
            borderColor: 'var(--error)',
            color: 'var(--error)',
          }}
        >
          <strong>Bài viết bị từ chối.</strong>
          {editor.latestReview?.comment && <p className="mt-1">{editor.latestReview.comment}</p>}
          <p className="mt-1">
            Khi lưu thay đổi, bài viết sẽ tự động chuyển về trạng thái Nháp (DRAFT) để bạn gửi duyệt
            lại.
          </p>
        </div>
      )}
      {editor.postStatus === 'UNPUBLISHED' && (
        <div
          role="status"
          className="mb-4 rounded-xl border p-4 text-sm"
          style={{
            background: 'var(--warning-light)',
            borderColor: 'var(--warning)',
            color: 'var(--warning)',
          }}
        >
          Bài viết đã ngừng xuất bản. Bạn có thể chỉnh sửa hoặc gửi duyệt lại; khi lưu thay đổi, bài
          viết sẽ tự động chuyển về trạng thái Nháp (DRAFT).
        </div>
      )}

      {/* ================= CKEDITOR THEME ================= */}
      <style jsx global>{`
        .sticky-editor-container .ck-editor__top {
          position: static !important;
          background: var(--surface) !important;
        }

        .sticky-editor-container .ck-toolbar {
          background: var(--surface) !important;
          border-color: var(--border) !important;
          border-top-left-radius: 0.75rem !important;
          border-top-right-radius: 0.75rem !important;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.04) !important;
        }

        .sticky-editor-container .ck-editor__main > .ck-editor__editable {
          background: var(--surface) !important;
          color: var(--text) !important;
          border-color: var(--border) !important;
        }

        .sticky-editor-container .ck-content {
          min-height: 450px !important;
          max-height: 600px !important;
          overflow-y: auto !important;
          border-bottom-left-radius: 0.75rem !important;
          border-bottom-right-radius: 0.75rem !important;
        }

        .sticky-editor-container .ck-editor__editable.ck-focused {
          border-color: var(--primary) !important;
        }

        .sticky-editor-container .ck.ck-button {
          color: var(--text-secondary) !important;
        }

        .sticky-editor-container .ck.ck-button:hover,
        .sticky-editor-container .ck.ck-button.ck-on {
          background: var(--hover) !important;
          color: var(--primary) !important;
        }

        .sticky-editor-container .ck.ck-dropdown__panel,
        .sticky-editor-container .ck.ck-list {
          background: var(--surface) !important;
          border-color: var(--border) !important;
        }

        .sticky-editor-container .ck.ck-list__item .ck-button {
          color: var(--text) !important;
        }

        .sticky-editor-container .ck.ck-list__item .ck-button:hover {
          background: var(--hover) !important;
          color: var(--primary) !important;
        }

        .sticky-editor-container .ck.ck-input {
          background: var(--surface) !important;
          color: var(--text) !important;
          border-color: var(--border) !important;
        }

        .sticky-editor-container .ck.ck-input:focus {
          border-color: var(--primary) !important;
        }

        .fullscreen-editor .ck-content {
          max-height: calc(100vh - 420px) !important;
          min-height: 450px !important;
        }
      `}</style>

      {/* ================= HEADER ================= */}
      <PostEditorHeader
        isEditMode={editor.isEditMode}
        id={editor.id}
        canEdit={canEdit}
        disabled={disabled}
        showActions={!editor.isEditMode}
        onBack={() => editor.navigate(-1)}
        onSaveDraft={() => void editor.submit('DRAFT')}
        onSubmitReview={() => setConfirmSubmit(true)}
      />

      {editor.isEditMode && editor.loadingPost ? (
        <PostDetailSkeleton />
      ) : (
        <>
          {editor.isEditMode && (
            <div className="mb-5">
              <ListActionBar
                selectedCount={editor.id ? 1 : 0}
                busy={actionBusy || editor.loading}
                onDelete={canDeletePost ? () => openDetailAction('delete') : undefined}
                canDelete={Boolean(canDeletePost) && !actionBusy}
                extraActions={detailActions}
              />
            </div>
          )}

          {/* ================= MAIN CONTENT ================= */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* ================= LEFT ================= */}
            <div className="space-y-5 xl:col-span-8">
              <PostContentPanel
                formData={editor.formData}
                fullscreen={editor.isFullscreen}
                disabled={disabled}
                uploadingContentImage={editor.uploadingContentImage}
                showSummary={editor.formData.categoryId !== RECRUITMENT_CATEGORY_ID}
                onFullscreenChange={editor.setIsFullscreen}
                onSaveDraft={() => void editor.submit('DRAFT')}
                onTitleChange={editor.handleTitleChange}
                onChange={editor.handleChange}
                onContentChange={editor.setContent}
                onPendingChange={editor.setUploadingContentImage}
                onRegisterPendingFile={editor.registerPendingMediaFile}
              />

              <PostSeoPanel
                formData={editor.formData}
                open={editor.showSeo}
                disabled={disabled}
                onToggle={() => editor.setShowSeo(!editor.showSeo)}
                onChange={editor.handleChange}
                onCheckbox={editor.handleCheckbox}
              />
            </div>

            {/* ================= RIGHT SIDEBAR ================= */}
            <PostSidebar
              formData={editor.formData}
              categories={editor.categories}
              selectedTags={editor.selectedTags}
              filteredTags={editor.filteredTags}
              availableTagCount={editor.availableTags.length}
              tagSearch={editor.tagSearch}
              showTagDropdown={editor.showTagDropdown}
              featuredImageUrl={editor.featuredImageUrl}
              uploadingImage={editor.uploadingImage}
              disabled={disabled}
              onChange={editor.handleChange}
              onTagSearchChange={editor.setTagSearch}
              onTagDropdownChange={editor.setShowTagDropdown}
              onToggleTag={editor.toggleTag}
              onCheckbox={editor.handleCheckbox}
              onImageUpload={editor.handleImageUpload}
              onOpenMedia={editor.openMediaLibrary}
              onRemoveFeatured={editor.removeFeaturedImage}
              onRemoveOg={editor.removeOgImage}
            />
          </div>
        </>
      )}

      {/* ================= MEDIA LIBRARY ================= */}
      <PostMediaLibraryModal
        open={editor.isMediaModalOpen}
        loading={editor.loadingMedia}
        items={editor.mediaItems}
        search={editor.mediaSearch}
        onSearchChange={editor.setMediaSearch}
        onSearch={editor.searchMediaLibrary}
        page={editor.mediaPage}
        pageSize={editor.mediaPageSize}
        totalItems={editor.mediaTotal}
        totalPages={editor.mediaTotalPages}
        onPageChange={editor.changeMediaPage}
        onPageSizeChange={editor.changeMediaPageSize}
        onClose={editor.closeMediaLibrary}
        onSelect={editor.handleSelectFromLibrary}
      />
      <ConfirmDialog
        open={confirmSubmit}
        onClose={() => setConfirmSubmit(false)}
        onConfirm={async () => {
          await editor.submit('PENDING');
          setConfirmSubmit(false);
        }}
        loading={editor.loading}
        title="Gửi bài viết đi kiểm duyệt?"
        confirmText="Gửi duyệt"
      >
        Bài viết sẽ chuyển sang trạng thái Chờ duyệt và không thể chỉnh sửa trong khi chờ xử lý.
      </ConfirmDialog>

      {pendingAction && confirmContent && (
        <ConfirmDialog
          open
          onClose={() => {
            if (!actionBusy) setPendingAction(null);
          }}
          onConfirm={() => void handleConfirmDetailAction()}
          title={confirmContent.title}
          message={confirmContent.message}
          confirmText={confirmContent.confirmText}
          cancelText="Hủy"
          danger={pendingAction === 'delete'}
          loading={actionBusy}
          buttonSize="compact"
          cancelButtonStyle={LIST_BUTTON_STYLES.secondary}
          confirmButtonStyle={confirmContent.confirmButtonStyle}
        >
          {pendingAction === 'withdraw' && (
            <div className="mt-3">
              <Textarea
                label="Lý do rút bài viết"
                value={actionReason}
                onChange={(event) => {
                  setActionReason(event.target.value);
                  if (actionReasonError) setActionReasonError('');
                }}
                rows={3}
                error={actionReasonError || undefined}
                required
              />
            </div>
          )}
        </ConfirmDialog>
      )}
    </div>
  );
}

function getDetailActionConfirmContent(action: DetailActionKey) {
  switch (action) {
    case 'withdraw':
      return {
        title: 'Rút bài viết về Nháp',
        message: 'Bài viết sẽ được chuyển về trạng thái Nháp.',
        confirmText: 'Rút về Nháp',
        confirmButtonStyle: LIST_BUTTON_STYLES.warningLight,
      };
    case 'publish':
      return {
        title: 'Xuất bản bài viết',
        message: 'Bài viết sẽ hiển thị công khai sau khi xuất bản.',
        confirmText: 'Xuất bản',
        confirmButtonStyle: LIST_BUTTON_STYLES.success,
      };
    case 'unpublish':
      return {
        title: 'Ngừng xuất bản bài viết',
        message: 'Bài viết sẽ ngừng hiển thị công khai trên website.',
        confirmText: 'Ngừng xuất bản',
        confirmButtonStyle: LIST_BUTTON_STYLES.warning,
      };
    case 'delete':
      return {
        title: 'Xóa bài viết',
        message: 'Bạn có chắc muốn xóa bài viết này?',
        confirmText: 'Xóa',
        confirmButtonStyle: LIST_BUTTON_STYLES.danger,
      };
  }
}

function PostDetailSkeleton() {
  return (
    <SkeletonGroup label="Đang tải chi tiết bài viết...">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Skeleton variant="block" className="h-9 w-24" />
          <Skeleton variant="block" className="h-9 w-28" />
          <Skeleton variant="block" className="h-9 w-20" />
        </div>
        <div className="flex items-center gap-1.5">
          <Skeleton variant="block" className="h-9 w-20" />
          <Skeleton variant="block" className="h-9 w-20" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-8">
          <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
            <Skeleton className="h-9 w-3/4 rounded-md" />
            <div className="mt-4 flex items-center gap-2">
              <Skeleton className="h-4 w-10" />
              <Skeleton variant="block" className="h-8 flex-1" />
            </div>
            <Skeleton variant="block" className="mt-4 h-20 w-full" />
            <Skeleton variant="block" className="mt-5 h-12 w-full rounded-b-none" />
            <Skeleton variant="block" className="h-[460px] w-full rounded-t-none" />
          </div>

          <div className="rounded-2xl border border-border bg-surface p-5">
            <Skeleton className="h-5 w-44 rounded-md" />
          </div>
        </div>

        <div className="space-y-5 xl:col-span-4">
          <div className="space-y-4 rounded-2xl border border-border bg-surface p-5">
            <Skeleton className="h-5 w-28 rounded-md" />
            <div className="space-y-2">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton variant="block" className="h-10 w-full" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-3.5 w-32" />
              <Skeleton variant="block" className="h-10 w-full" />
            </div>
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-4" />
              <Skeleton className="h-4 w-36" />
            </div>
          </div>

          <div className="space-y-4 rounded-2xl border border-border bg-surface p-5">
            <Skeleton className="h-5 w-28 rounded-md" />
            <Skeleton variant="block" className="h-44 w-full" />
          </div>

          <div className="space-y-4 rounded-2xl border border-border bg-surface p-5">
            <Skeleton className="h-5 w-36 rounded-md" />
            <div className="space-y-2">
              <Skeleton className="h-3.5 w-20" />
              <Skeleton variant="block" className="h-9 w-full" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-3.5 w-16" />
              <Skeleton variant="block" className="h-16 w-full" />
            </div>
            <Skeleton variant="block" className="h-10 w-full" />
          </div>
        </div>
      </div>
    </SkeletonGroup>
  );
}
