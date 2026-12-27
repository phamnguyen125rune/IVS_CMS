'use client';

import type { ReactNode } from 'react';
import { Skeleton } from '@/components/ui/Skeleton';

export interface ListDataGridColumn<T> {
  key: string;
  header: ReactNode;
  render: (row: T, index: number) => ReactNode;
  className?: string;
  headerClassName?: string;
  align?: 'left' | 'center' | 'right';
  nowrap?: boolean;
}

export interface ListDataGridProps<T> {
  rows: T[];
  columns: ListDataGridColumn<T>[];
  rowKey: (row: T) => string | number;
  loading?: boolean;
  skeletonRowCount?: number;
  emptyText?: string;
  startIndex?: number;
  selectedRowKeys?: Array<string | number>;
  onToggleRow?: (rowKey: string | number) => void;
  onTogglePage?: (checked: boolean) => void;
  minWidth?: string;
}

export function ListDataGrid<T>({
  rows,
  columns,
  rowKey,
  loading = false,
  skeletonRowCount = 10,
  emptyText = 'Chưa có dữ liệu.',
  startIndex = 0,
  selectedRowKeys = [],
  onToggleRow,
  onTogglePage,
  minWidth = '820px',
}: ListDataGridProps<T>) {
  const allVisibleSelected =
    rows.length > 0 && rows.every((row) => selectedRowKeys.includes(rowKey(row)));

  return (
    <div
      className="w-full min-w-0 max-w-full overflow-x-auto overscroll-x-contain rounded-md border"
      style={{
        borderColor: 'var(--border)',
        background: 'var(--surface)',
        WebkitOverflowScrolling: 'touch',
      }}
    >
      <table className="w-full table-fixed text-sm 2xl:min-w-0" style={{ minWidth }}>
        <thead>
          <tr
            className="border-b"
            style={{
              borderColor: 'var(--border)',
              background: 'var(--surface-secondary)',
            }}
          >
            <th className="w-12 px-3 py-3 text-center">
              {onTogglePage && (
                <input
                  type="checkbox"
                  aria-label="Chọn tất cả dòng trên trang hiện tại"
                  checked={allVisibleSelected}
                  onChange={(event) => onTogglePage(event.target.checked)}
                  className="h-4 w-4 accent-primary"
                />
              )}
            </th>
            {columns.map((column) => (
              <th
                key={column.key}
                className={[
                  'px-3 py-3 text-center text-xs font-semibold uppercase tracking-wide sm:px-4 lg:px-5',
                  column.headerClassName,
                  column.className,
                ]
                  .filter(Boolean)
                  .join(' ')}
                style={{ color: 'var(--text-muted)' }}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {loading ? (
            Array.from({ length: skeletonRowCount }, (_, rowIndex) => (
              <tr
                key={`skeleton-${rowIndex}`}
                aria-hidden="true"
                className="border-t"
                style={{ borderColor: 'var(--border)' }}
              >
                <td className="px-3 py-3 text-center sm:px-4 lg:px-5 lg:py-3.5">
                  {onToggleRow && <Skeleton inline className="h-4 w-4" />}
                </td>

                {columns.map((column, columnIndex) => {
                  const alignClass =
                    column.align === 'center'
                      ? 'text-center'
                      : column.align === 'right'
                        ? 'text-right'
                        : 'text-left';
                  const skeletonWidths = ['w-10', 'w-28', 'w-36', 'w-20', 'w-24', 'w-20', 'w-24'];
                  const skeletonWidth =
                    skeletonWidths[(columnIndex + rowIndex) % skeletonWidths.length];

                  return (
                    <td
                      key={column.key}
                      className={[
                        'px-3 py-3 sm:px-4 lg:px-5 lg:py-3.5',
                        alignClass,
                        column.nowrap ? 'whitespace-nowrap' : '',
                        column.className,
                      ]
                        .filter(Boolean)
                        .join(' ')}
                    >
                      <Skeleton inline className={`h-4 ${skeletonWidth}`} />
                    </td>
                  );
                })}
              </tr>
            ))
          ) : rows.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length + 1}
                className="px-5 py-12 text-center"
                style={{ color: 'var(--text-muted)' }}
              >
                {emptyText}
              </td>
            </tr>
          ) : (
            rows.map((row, index) => {
              const key = rowKey(row);
              const selected = selectedRowKeys.includes(key);

              return (
                <tr
                  key={key}
                  className={`border-t transition-colors hover:bg-hover ${
                    selected ? 'bg-surface-secondary' : ''
                  }`}
                  style={{ borderColor: 'var(--border)' }}
                >
                  <td className="px-3 py-3 text-center">
                    {onToggleRow && (
                      <input
                        type="checkbox"
                        aria-label={`Chọn dòng ${startIndex + index + 1}`}
                        checked={selected}
                        onChange={() => onToggleRow(key)}
                        className="h-4 w-4 accent-primary"
                      />
                    )}
                  </td>

                  {columns.map((column) => {
                    const alignClass =
                      column.align === 'center'
                        ? 'text-center'
                        : column.align === 'right'
                          ? 'text-right'
                          : 'text-left';

                    return (
                      <td
                        key={column.key}
                        className={[
                          'px-3 py-3 sm:px-4 lg:px-5 lg:py-3.5',
                          alignClass,
                          column.nowrap ? 'whitespace-nowrap' : '',
                          column.className,
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      >
                        {column.render(row, startIndex + index)}
                      </td>
                    );
                  })}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
