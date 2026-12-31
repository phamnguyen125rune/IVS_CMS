'use client';

import { ChevronDown, ChevronUp, Search, X } from 'lucide-react';
import type { FormEvent, ReactNode } from 'react';
import { useToast } from '@/components/ui';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import type { SelectOption } from '@/components/ui/Select';
import { LIST_BUTTON_STYLES } from './button-colors';
import { validateListFilters } from './list-filter-utils';

export type ListSearchField = (
  | {
      name: string;
      label: string;
      type: 'text';
      placeholder?: string;
    }
  | {
      name: string;
      label: string;
      type: 'select';
      options: SelectOption[];
    }
  | {
      name: string;
      label: string;
      type: 'date';
      min?: string;
      max?: string;
    }
  | {
      name: string;
      label: string;
      type: 'number';
      min?: number;
      max?: number;
      step?: string | number;
      placeholder?: string;
    }
) & {
  validate?: (value: string, values: Record<string, string>) => string | null;
};

export interface ListSearchFiltersProps {
  fields: ListSearchField[];
  values: Record<string, string>;
  onChange: (name: string, value: string) => void;
  onSearch: () => void;
  onReset: () => void;
  tabs?: ReactNode;
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
  compactFieldName?: string;
  compactPlaceholder?: string;
}

export function ListSearchFilters({
  fields,
  values,
  onChange,
  onSearch,
  onReset,
  tabs,
  collapsed = false,
  onToggleCollapsed,
  compactFieldName,
  compactPlaceholder = 'Tìm kiếm',
}: ListSearchFiltersProps) {
  const toast = useToast();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validateListFilters(fields, values);
    if (!validation.valid) {
      toast.warning(validation.message ?? 'Bộ lọc tìm kiếm không hợp lệ.');
      return;
    }
    onSearch();
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-lg border border-border bg-surface p-3"
      aria-label="Tìm kiếm và lọc danh sách"
    >
      <div className="flex min-w-0 flex-nowrap items-center gap-2">
        {tabs && (
          <div className="min-w-0 max-w-[35%] shrink-0 overflow-x-auto sm:max-w-[45%]">{tabs}</div>
        )}
        {collapsed && compactFieldName && (
          <div className="min-w-0 flex-1">
            <Input
              aria-label={compactPlaceholder}
              value={values[compactFieldName] ?? ''}
              placeholder={compactPlaceholder}
              onChange={(event) => onChange(compactFieldName, event.target.value)}
            />
          </div>
        )}
        {collapsed && (
          <Button
            type="submit"
            size="compact"
            className="shrink-0 hover:brightness-90"
            style={LIST_BUTTON_STYLES.primary}
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Tìm kiếm</span>
          </Button>
        )}
        {!collapsed && (
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <Button
              type="submit"
              size="compact"
              className="hover:brightness-90"
              style={LIST_BUTTON_STYLES.primary}
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Tìm kiếm</span>
            </Button>
            <Button
              type="button"
              size="compact"
              onClick={onReset}
              aria-label="Xóa lọc"
              title="Xóa lọc"
              style={LIST_BUTTON_STYLES.secondary}
            >
              <X className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Xóa lọc</span>
            </Button>
          </div>
        )}
        {onToggleCollapsed && (
          <button
            type="button"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-hover hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            onClick={onToggleCollapsed}
            aria-label={collapsed ? 'Mở rộng bộ lọc' : 'Thu gọn bộ lọc'}
            aria-expanded={!collapsed}
            title={collapsed ? 'Mở rộng bộ lọc' : 'Thu gọn bộ lọc'}
          >
            {collapsed ? (
              <ChevronDown className="h-[18px] w-[18px]" aria-hidden="true" />
            ) : (
              <ChevronUp className="h-[18px] w-[18px]" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {!collapsed && (
        <div className="mt-3 border-t border-border pt-3">
          <div className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {fields.map((field) =>
              field.type === 'text' ? (
                <Input
                  key={field.name}
                  label={field.label}
                  value={values[field.name] ?? ''}
                  placeholder={field.placeholder}
                  onChange={(event) => onChange(field.name, event.target.value)}
                />
              ) : field.type === 'date' ? (
                <Input
                  key={field.name}
                  type="date"
                  label={field.label}
                  value={values[field.name] ?? ''}
                  min={field.min}
                  max={field.max}
                  onChange={(event) => onChange(field.name, event.target.value)}
                />
              ) : field.type === 'number' ? (
                <Input
                  key={field.name}
                  type="number"
                  label={field.label}
                  value={values[field.name] ?? ''}
                  min={field.min}
                  max={field.max}
                  step={field.step}
                  placeholder={field.placeholder}
                  onChange={(event) => onChange(field.name, event.target.value)}
                />
              ) : (
                <Select
                  key={field.name}
                  label={field.label}
                  value={values[field.name] ?? 'ALL'}
                  options={field.options}
                  onChange={(event) => onChange(field.name, event.target.value)}
                />
              )
            )}
          </div>
        </div>
      )}
    </form>
  );
}
