import { Folder, Pencil, Tag as TagIcon, Trash2 } from 'lucide-react';

import { LIST_BUTTON_STYLES } from '@/components/admin/list-management/button-colors';
import { Button, Modal, Skeleton, SkeletonGroup } from '@/components/ui';
import { formatDate } from '@/utils/format';

import type { PostCategoryRow } from '../hooks/usePostCategories';

interface PostCategoryDetailModalProps {
  item: PostCategoryRow | null;
  loading: boolean;
  busy?: boolean;
  onClose: () => void;
  onEdit?: (item: PostCategoryRow) => void;
  onDelete?: (item: PostCategoryRow) => void;
}

export default function PostCategoryDetailModal({
  item,
  loading,
  busy = false,
  onClose,
  onEdit,
  onDelete,
}: PostCategoryDetailModalProps) {
  if (!loading && !item) return null;

  const isCategory = item?.kind === 'categories';
  const showActions = !loading && Boolean(item);

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      title={isCategory ? 'Chi tiết danh mục bài viết' : 'Chi tiết thẻ từ khóa'}
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {showActions && item && (
              <>
                {isCategory && onEdit && (
                  <Button
                    type="button"
                    size="compact"
                    disabled={busy}
                    onClick={() => onEdit(item)}
                    style={LIST_BUTTON_STYLES.warning}
                    className="hover:brightness-90"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Chỉnh sửa
                  </Button>
                )}

                {onDelete && (
                  <Button
                    type="button"
                    variant="danger"
                    size="compact"
                    disabled={busy}
                    onClick={() => onDelete(item)}
                    style={LIST_BUTTON_STYLES.danger}
                    className="hover:brightness-90"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Xóa
                  </Button>
                )}
              </>
            )}
          </div>

          <Button
            type="button"
            variant="outline"
            size="compact"
            onClick={onClose}
            className="ml-auto"
          >
            Đóng
          </Button>
        </div>
      }
    >
      {loading ? (
        <PostCategoryDetailSkeleton />
      ) : item ? (
        <div>
          <div className="mb-5 flex items-center gap-3 rounded-xl bg-surface-secondary p-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary-light text-primary-text">
              {isCategory ? (
                <Folder className="h-5 w-5" aria-hidden="true" />
              ) : (
                <TagIcon className="h-5 w-5" aria-hidden="true" />
              )}
            </div>

            <div className="min-w-0">
              <div className="truncate text-base font-bold text-text">{item.name}</div>
              <div className="mt-0.5 truncate font-mono text-xs text-text-muted">
                {item.slug || '—'}
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Info label="ID" value={String(item.id)} />
            <Info label="Phân loại" value={isCategory ? 'Danh mục bài viết' : 'Thẻ từ khóa'} />
            <Info label="Ngày tạo" value={formatDate(item.createdAt)} />
            <Info label="Cập nhật" value={formatDate(item.updatedAt)} />
          </div>
        </div>
      ) : null}
    </Modal>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border p-3">
      <div className="text-xs font-semibold uppercase tracking-wide text-text-muted">{label}</div>
      <div className="mt-1 break-words text-sm font-medium text-text">{value}</div>
    </div>
  );
}

function PostCategoryDetailSkeleton() {
  return (
    <SkeletonGroup label="Đang tải chi tiết...">
      <div className="mb-5 flex items-center gap-3 rounded-xl bg-surface-secondary p-4">
        <Skeleton variant="block" className="h-12 w-12 shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="flex h-6 items-center">
            <Skeleton className="h-4 w-44 rounded-md" />
          </div>
          <div className="mt-0.5 flex h-4 items-center">
            <Skeleton className="h-3 w-36 rounded-md" />
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <InfoSkeleton labelWidth="w-10" valueWidth="w-16" />
        <InfoSkeleton labelWidth="w-20" valueWidth="w-32" />
        <InfoSkeleton labelWidth="w-20" valueWidth="w-28" />
        <InfoSkeleton labelWidth="w-20" valueWidth="w-28" />
      </div>
    </SkeletonGroup>
  );
}

function InfoSkeleton({ labelWidth, valueWidth }: { labelWidth: string; valueWidth: string }) {
  return (
    <div className="rounded-xl border border-border p-3" aria-hidden="true">
      <div className="flex h-4 items-center">
        <Skeleton className={`h-3 rounded ${labelWidth}`} />
      </div>
      <div className="mt-1 flex h-5 items-center">
        <Skeleton className={`h-4 rounded ${valueWidth}`} />
      </div>
    </div>
  );
}
