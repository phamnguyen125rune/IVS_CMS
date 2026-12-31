import type { HTMLAttributes, ReactNode } from 'react';

export interface ListPageProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
}

export function ListPage({ children, className = '', ...props }: ListPageProps) {
  return (
    <section className={['min-w-0 space-y-2', className].filter(Boolean).join(' ')} {...props}>
      {children}
    </section>
  );
}

export interface ListPageHeaderProps {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}

export function ListPageHeader({ title, description, actions }: ListPageHeaderProps) {
  return (
    <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h1 className="font-display text-xl font-bold text-text">{title}</h1>
        {description && <p className="mt-1 text-sm text-text-muted">{description}</p>}
      </div>
      {actions && <div className="min-w-0 sm:ml-auto">{actions}</div>}
    </header>
  );
}
