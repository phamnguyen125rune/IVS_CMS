'use client';

import { Check } from 'lucide-react';
import { ABOUT_COLOR_THEME_MAP, ABOUT_COLOR_THEME_OPTIONS } from '@/features/about/about.constants';

interface AboutColorPickerProps {
  value: string;
  onChange: (theme: string) => void;
  disabled?: boolean;
}

export default function AboutColorPicker({
  value,
  onChange,
  disabled = false,
}: AboutColorPickerProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {ABOUT_COLOR_THEME_OPTIONS.map((key) => {
        const meta = ABOUT_COLOR_THEME_MAP[key];
        const selected = value === key;
        return (
          <button
            key={key}
            type="button"
            disabled={disabled}
            onClick={() => onChange(key)}
            title={meta.label}
            className={`inline-flex items-center gap-2 rounded-md border bg-surface-secondary px-3 py-1.5 text-xs font-medium text-text transition-colors disabled:opacity-50 ${
              selected ? 'border-primary ring-2 ring-primary' : 'border-border hover:bg-hover'
            }`}
          >
            <span
              className={`flex h-4 w-4 items-center justify-center rounded-full text-white ${meta.swatchClass}`}
            >
              {selected && <Check size={10} strokeWidth={3} />}
            </span>
            <span>{meta.label}</span>
          </button>
        );
      })}
    </div>
  );
}
