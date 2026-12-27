'use client';

export interface ListTabItem {
  key: string;
  label: string;
  count?: number;
}

export interface ListTabsProps {
  label: string;
  tabs: ListTabItem[];
  activeTab: string;
  onChange: (key: string) => void;
  className?: string;
}

export function ListTabs({ label, tabs, activeTab, onChange, className = '' }: ListTabsProps) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={[
        'flex w-fit max-w-full shrink-0 gap-1 overflow-x-auto rounded-lg bg-surface-tertiary p-1',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {tabs.map((tab) => {
        const active = tab.key === activeTab;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.key)}
            className={[
              'inline-flex min-h-9 shrink-0 items-center justify-center gap-[7.2px] rounded-md border px-[14.4px] py-[7.2px] text-[13px] font-semibold transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
              active
                ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                : 'border-transparent bg-transparent text-text-secondary hover:bg-surface hover:text-text',
            ].join(' ')}
          >
            {tab.label}
            {typeof tab.count === 'number' && (
              <span
                className={`px-[5px] py-[1.5px] text-[12px] ${
                  active ? 'bg-white/20 text-inherit' : 'bg-surface text-text-muted'
                }`}
              >
                {tab.count.toLocaleString('vi-VN')}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
