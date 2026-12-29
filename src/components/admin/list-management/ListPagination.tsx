'use client';

import { ChevronLeft, ChevronRight, CornerDownRight } from 'lucide-react';
import { useEffect, useId, useState, type FormEvent } from 'react';
import Button from '@/components/ui/Button';
import Select from '@/components/ui/Select';

export const LIST_PAGE_SIZE_OPTIONS = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000] as const;

export interface ListPaginationProps {
  totalItems: number;
  page: number;
  pageSize: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  pageSizeOptions?: readonly number[];
}

export function ListPagination({
  totalItems,
  page,
  pageSize,
  totalPages,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = LIST_PAGE_SIZE_OPTIONS,
}: ListPaginationProps) {
  const [pageInput, setPageInput] = useState(String(page));
  const pageInputId = useId();

  useEffect(() => {
    setPageInput(String(page));
  }, [page]);

  const firstItem = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastItem = Math.min(page * pageSize, totalItems);

  const goToPage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const requestedPage = Number(pageInput);
    if (!Number.isInteger(requestedPage)) {
      setPageInput(String(page));
      return;
    }
    onPageChange(Math.min(totalPages, Math.max(1, requestedPage)));
  };

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface px-4 py-3 text-sm text-text-secondary lg:flex-row lg:items-center lg:justify-between">
      <label className="flex items-center gap-2">
        <span className="shrink-0">Số dòng / trang</span>
        <Select
          aria-label="Số dòng trên mỗi trang"
          value={pageSize}
          options={pageSizeOptions.map((size) => ({ value: size, label: String(size) }))}
          onChange={(event) => onPageSizeChange(Number(event.target.value))}
          className="h-9 w-auto min-w-20 py-1"
        />
      </label>

      <div className="flex flex-wrap items-center justify-between gap-3 lg:justify-end">
        <span aria-live="polite">
          {firstItem}–{lastItem} / {totalItems.toLocaleString('vi-VN')}
        </span>

        <form onSubmit={goToPage} className="flex items-center gap-2">
          <label htmlFor={pageInputId} className="whitespace-nowrap">
            Trang
          </label>
          <input
            id={pageInputId}
            type="number"
            min={1}
            max={totalPages}
            value={pageInput}
            onChange={(event) => setPageInput(event.target.value)}
            className="h-9 w-20 rounded-lg border border-border bg-surface px-2 text-center text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            aria-label="Số trang cần đến"
          />
          <Button type="submit" variant="outline" size="compact" aria-label="Đến trang đã nhập">
            Đến
          </Button>
        </form>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="compact-sm"
            aria-label="Trang trước"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Trước
          </Button>
          <Button
            type="button"
            variant="outline"
            size="compact-sm"
            aria-label="Trang sau"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            Sau
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
