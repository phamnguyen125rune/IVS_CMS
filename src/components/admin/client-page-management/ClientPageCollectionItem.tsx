'use client';

import type { ReactNode } from 'react';

export interface ClientPageCollectionItemProps {
  hidden?: boolean;
  children: ReactNode;
  actions?: ReactNode;
  layout?: 'row' | 'compact';
  className?: string;
}

/**
 * Khung mục lặp (thẻ giá trị, mốc lịch sử, thành viên, section bố cục...) bên trong tab biên tập.
 */
export function ClientPageCollectionItem({
  hidden = false,
  children,
  actions,
  layout = 'row',
  className = '',
}: ClientPageCollectionItemProps) {
  return (
    <div
      className={[
        'rounded-lg border border-border bg-background p-3 transition-opacity',
        hidden ? 'opacity-60' : 'opacity-100',
        layout === 'row'
          ? 'flex flex-col justify-between gap-3 sm:flex-row sm:items-start'
          : 'flex items-center gap-3',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="min-w-0 flex-1">{children}</div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-1.5">{actions}</div>}
    </div>
  );
}

export interface ClientPageEmptyStateProps {
  message: string;
  className?: string;
}

/**
 * Trạng thái rỗng thống nhất cho danh sách mục con trong các tab biên tập Trang khách.
 */
export function ClientPageEmptyState({ message, className = '' }: ClientPageEmptyStateProps) {
  return (
    <div
      className={[
        'rounded-lg border border-dashed border-border bg-background px-4 py-8 text-center text-sm text-text-muted',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {message}
    </div>
  );
}
