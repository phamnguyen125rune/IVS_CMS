'use client';

interface CategorySelectFieldProps {
  label?: string;
  value: string;
  options: string[];
  required?: boolean;
  disabled?: boolean;
  onChange: (value: string) => void;
}

/**
 * Pure DB-backed category selector reading exclusively from `project_categories`.
 */
export default function CategorySelectField({
  label = 'Lĩnh vực *',
  value,
  options,
  required = true,
  disabled = false,
  onChange,
}: CategorySelectFieldProps) {
  const uniqueOptions = Array.from(
    new Set(options.map((c) => c.trim()).filter(Boolean))
  );

  // If an existing project has a legacy category value not yet in `project_categories`, keep it visible
  const selectOptions =
    value.trim() && !uniqueOptions.includes(value.trim())
      ? [value.trim(), ...uniqueOptions]
      : uniqueOptions;

  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-text">{label}</label>
      <select
        value={value}
        required={required}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-text outline-none transition-colors focus:border-primary disabled:opacity-60"
      >
        <option value="">
          {uniqueOptions.length > 0
            ? '-- Chọn lĩnh vực --'
            : '-- Chưa có lĩnh vực nào (tạo ở Quản lý lĩnh vực) --'}
        </option>
        {selectOptions.map((cat) => (
          <option key={cat} value={cat}>
            {cat}
          </option>
        ))}
      </select>
    </div>
  );
}
