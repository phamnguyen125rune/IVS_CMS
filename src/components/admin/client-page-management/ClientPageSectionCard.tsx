import type { ReactNode } from 'react';

export interface ClientPageSectionCardProps {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * Thẻ khối nội dung phẳng chuẩn cho các khu vực cấu hình/biên tập Trang khách.
 * Đồng bộ kiểu viền phẳng (border-border, bg-surface, rounded-lg, không đổ bóng).
 */
export function ClientPageSectionCard({
  title,
  description,
  actions,
  children,
  className = '',
}: ClientPageSectionCardProps) {
  const hasHeader = Boolean(title || description || actions);

  return (
    <div
      className={['space-y-3 rounded-lg border border-border bg-surface p-4', className]
        .filter(Boolean)
        .join(' ')}
    >
      {hasHeader && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
          <div className="min-w-0">
            {title && <h3 className="text-sm font-semibold text-text">{title}</h3>}
            {description && <p className="mt-0.5 text-xs text-text-muted">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </div>
  );
}
