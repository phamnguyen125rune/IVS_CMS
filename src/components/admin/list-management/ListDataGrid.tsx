'use client';

import type { HTMLAttributes, ReactNode } from 'react';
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
  rowProps?: (row: T, index: number) => HTMLAttributes<HTMLTableRowElement>;
}

const CHECKBOX_COLUMN_WIDTH = '40px';
const INDEX_COLUMN_WIDTH = '56px';
const CHECKBOX_COLUMN_STYLE = {
  width: CHECKBOX_COLUMN_WIDTH,
  minWidth: CHECKBOX_COLUMN_WIDTH,
  maxWidth: CHECKBOX_COLUMN_WIDTH,
};
const INDEX_COLUMN_STYLE = {
  width: INDEX_COLUMN_WIDTH,
  minWidth: INDEX_COLUMN_WIDTH,
  maxWidth: INDEX_COLUMN_WIDTH,
};

function isIndexColumn<T>(column: ListDataGridColumn<T>) {
  return column.key === 'index' || column.header === 'STT';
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
  rowProps,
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
        <colgroup>
          <col style={CHECKBOX_COLUMN_STYLE} />
          {columns.map((column) => (
            <col key={column.key} style={isIndexColumn(column) ? INDEX_COLUMN_STYLE : undefined} />
          ))}
        </colgroup>
        <thead>
          <tr
            className="border-b"
            style={{
              borderColor: 'var(--border)',
              background: 'var(--surface-secondary)',
            }}
          >
            <th className="w-10 px-2 py-3 text-center" style={CHECKBOX_COLUMN_STYLE}>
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
            {columns.map((column) => {
              const compactIndex = isIndexColumn(column);

              return (
                <th
                  key={column.key}
                  className={[
                    compactIndex
                      ? 'w-14 whitespace-nowrap px-2 py-3 text-center text-xs font-semibold uppercase tracking-wide'
                      : 'px-3 py-3 text-center text-xs font-semibold uppercase tracking-wide sm:px-4 lg:px-5',
                    column.headerClassName,
                    compactIndex ? '' : column.className,
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  style={{
                    color: 'var(--text-muted)',
                    ...(compactIndex ? INDEX_COLUMN_STYLE : undefined),
                  }}
                >
                  {column.header}
                </th>
              );
            })}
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
                <td className="w-10 px-2 py-3 text-center lg:py-3.5" style={CHECKBOX_COLUMN_STYLE}>
                  {onToggleRow && <Skeleton inline className="h-4 w-4" />}
                </td>

                {columns.map((column, columnIndex) => {
                  const compactIndex = isIndexColumn(column);
                  const alignClass =
                    column.align === 'center'
                      ? 'text-center'
                      : column.align === 'right'
                        ? 'text-right'
                        : 'text-left';
                  const skeletonWidths = ['w-10', 'w-28', 'w-36', 'w-20', 'w-24', 'w-20', 'w-24'];
                  const skeletonWidth = compactIndex
                    ? 'w-6'
                    : skeletonWidths[(columnIndex + rowIndex) % skeletonWidths.length];

                  return (
                    <td
                      key={column.key}
                      className={[
                        compactIndex
                          ? 'w-14 whitespace-nowrap px-2 py-3 lg:py-3.5'
                          : 'px-3 py-3 sm:px-4 lg:px-5 lg:py-3.5',
                        alignClass,
                        column.nowrap ? 'whitespace-nowrap' : '',
                        compactIndex ? '' : column.className,
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      style={compactIndex ? INDEX_COLUMN_STYLE : undefined}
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
              const extraRowProps = rowProps?.(row, startIndex + index);
              const { className: extraRowClassName, ...restRowProps } = extraRowProps ?? {};

              return (
                <tr
                  key={key}
                  {...restRowProps}
                  className={[
                    'border-t transition-colors hover:bg-hover',
                    selected ? 'bg-surface-secondary' : '',
                    extraRowClassName,
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  style={{ borderColor: 'var(--border)', ...extraRowProps?.style }}
                >
                  <td className="w-10 px-2 py-3 text-center" style={CHECKBOX_COLUMN_STYLE}>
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
                    const compactIndex = isIndexColumn(column);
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
                          compactIndex
                            ? 'w-14 whitespace-nowrap px-2 py-3 lg:py-3.5'
                            : 'px-3 py-3 sm:px-4 lg:px-5 lg:py-3.5',
                          alignClass,
                          column.nowrap ? 'whitespace-nowrap' : '',
                          compactIndex ? '' : column.className,
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        style={compactIndex ? INDEX_COLUMN_STYLE : undefined}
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
