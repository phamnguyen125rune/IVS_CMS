'use client';

import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';

export interface ClientPageSkeletonProps {
  showPreview?: boolean;
  cards?: number;
  label?: string;
}

/**
 * Skeleton loading khớp bố cục 2 cột (biên tập + xem trước) của trang quản lý Trang khách.
 */
export function ClientPageSkeleton({
  showPreview = true,
  cards = 3,
  label = 'Đang tải cấu hình trang...',
}: ClientPageSkeletonProps) {
  return (
    <SkeletonGroup
      label={label}
      className={`grid grid-cols-1 items-start gap-3 ${
        showPreview ? 'xl:grid-cols-[minmax(0,1fr)_minmax(420px,48%)]' : ''
      }`}
    >
      <div className="space-y-3">
        {Array.from({ length: cards }).map((_, index) => (
          <div key={index} className="space-y-3 rounded-lg border border-border bg-surface p-4">
            <Skeleton className="h-4 w-40" />
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <Skeleton variant="block" className="h-9 w-full" />
              <Skeleton variant="block" className="h-9 w-full" />
            </div>
            <Skeleton variant="block" className="h-16 w-full" />
          </div>
        ))}
      </div>

      {showPreview && (
        <div className="flex h-[520px] flex-col overflow-hidden rounded-lg border border-border bg-surface-secondary">
          <div className="space-y-2 border-b border-border bg-surface p-3">
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-28" />
              <Skeleton variant="block" className="h-7 w-32" />
            </div>
            <Skeleton variant="block" className="h-2 w-full" />
          </div>
          <div className="flex-1 p-3">
            <Skeleton variant="block" className="h-full w-full" />
          </div>
        </div>
      )}
    </SkeletonGroup>
  );
}
