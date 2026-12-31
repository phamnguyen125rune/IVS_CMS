'use client';

import type { HTMLAttributes, ReactNode } from 'react';

export interface ClientPageShellProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
}

/**
 * Khung gốc cho các trang quản lý Trang khách.
 * Không thêm padding ngoài vì padding Admin được áp dụng tập trung ở Admin layout.
 */
export function ClientPageShell({ children, className = '', ...props }: ClientPageShellProps) {
  return (
    <section
      className={['min-w-0 space-y-2 pb-6 text-text', className].filter(Boolean).join(' ')}
      {...props}
    >
      {children}
    </section>
  );
}

export interface ClientPageSplitLayoutProps {
  showPreview: boolean;
  editor: ReactNode;
  preview?: ReactNode;
  className?: string;
}

/**
 * Bố cục 2 cột (nội dung biên tập + khung xem trước trực tiếp) cho trang quản lý Trang khách.
 */
export function ClientPageSplitLayout({
  showPreview,
  editor,
  preview,
  className = '',
}: ClientPageSplitLayoutProps) {
  const hasPreview = showPreview && Boolean(preview);

  return (
    <div
      className={[
        'grid grid-cols-1 items-start gap-3',
        hasPreview ? 'xl:grid-cols-[minmax(0,1fr)_minmax(420px,48%)]' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="min-w-0">{editor}</div>
      {hasPreview && <div className="min-w-0">{preview}</div>}
    </div>
  );
}
