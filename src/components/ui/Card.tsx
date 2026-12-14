import * as React from 'react';

export type CardPadding = 'none' | 'sm' | 'md' | 'lg';

export interface CardProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  footer?: React.ReactNode;
  padding?: CardPadding;
}

const BODY_PADDING_CLASSES: Record<CardPadding, string> = {
  none: '',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8',
};

export function Card({
  title,
  description,
  actions,
  footer,
  padding = 'md',
  className = '',
  children,
  ...props
}: CardProps) {
  const hasHeader = Boolean(title || description || actions);

  return (
    <div
      className={['rounded-2xl border border-border bg-surface text-text shadow-sm', className]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {hasHeader && (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
          <div className="min-w-0 flex-1">
            {title && (
              <h2 className="font-display text-base font-semibold text-text sm:text-lg">{title}</h2>
            )}
            {description && <p className="mt-1 text-sm text-text-secondary">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
      )}

      <div className={BODY_PADDING_CLASSES[padding]}>{children}</div>

      {footer && (
        <div className="border-t border-border bg-surface-secondary/50 px-5 py-3.5 sm:px-6 rounded-b-2xl">
          {footer}
        </div>
      )}
    </div>
  );
}

export default Card;
