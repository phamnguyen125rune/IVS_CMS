'use client';

import { ClientPageSectionCard } from '@/components/admin/client-page-management';
import { Input, Select, Textarea } from '@/components/ui';
import type { AboutBgVariant } from '@/types/about.type';

interface SectionHeaderFieldsProps {
  title: string;
  eyebrow?: string | null;
  heading?: string | null;
  description?: string | null;
  bgVariant: AboutBgVariant;
  columns?: number;
  columnOptions?: number[];
  disabled?: boolean;
  onChange: (patch: {
    eyebrow?: string;
    heading?: string;
    description?: string;
    bgVariant?: AboutBgVariant;
    columns?: number;
  }) => void;
}

export default function SectionHeaderFields({
  title,
  eyebrow,
  heading,
  description,
  bgVariant,
  columns,
  columnOptions,
  disabled = false,
  onChange,
}: SectionHeaderFieldsProps) {
  return (
    <ClientPageSectionCard title={title}>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Input
          label="Nhãn nhỏ"
          value={eyebrow || ''}
          disabled={disabled}
          onChange={(e) => onChange({ eyebrow: e.target.value })}
          placeholder="Tùy chọn"
        />

        <Input
          label="Tiêu đề khu vực"
          value={heading || ''}
          disabled={disabled}
          onChange={(e) => onChange({ heading: e.target.value })}
          placeholder="Tùy chọn"
        />
      </div>

      <Textarea
        label="Mô tả ngắn"
        rows={2}
        value={description || ''}
        disabled={disabled}
        onChange={(e) => onChange({ description: e.target.value })}
        placeholder="Tùy chọn mô tả ngắn dưới tiêu đề..."
      />

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Select
          label="Kiểu nền section"
          value={bgVariant}
          disabled={disabled}
          onChange={(e) => onChange({ bgVariant: e.target.value as AboutBgVariant })}
          options={[
            { value: 'background', label: 'Nền chính' },
            { value: 'surface', label: 'Nền phụ' },
          ]}
        />

        {columnOptions && columnOptions.length > 0 && (
          <Select
            label="Số cột"
            value={columns}
            disabled={disabled}
            onChange={(e) => onChange({ columns: Number(e.target.value) })}
            options={columnOptions.map((c) => ({ value: c, label: `${c} cột` }))}
          />
        )}
      </div>
    </ClientPageSectionCard>
  );
}
