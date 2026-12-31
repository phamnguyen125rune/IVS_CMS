'use client';

import {
  ABOUT_ICON_MAP,
  ABOUT_ICON_OPTIONS,
  getAboutColorThemeClass,
} from '@/features/about/about.constants';

interface AboutIconPickerProps {
  value: string;
  colorTheme?: string;
  onChange: (iconKey: string) => void;
  disabled?: boolean;
}

export default function AboutIconPicker({
  value,
  colorTheme = 'blue',
  onChange,
  disabled = false,
}: AboutIconPickerProps) {
  const activeClass = getAboutColorThemeClass(colorTheme);

  return (
    <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
      {ABOUT_ICON_OPTIONS.map(({ key, label }) => {
        const Icon = ABOUT_ICON_MAP[key];
        const selected = value === key;
        return (
          <button
            key={key}
            type="button"
            disabled={disabled}
            onClick={() => onChange(key)}
            title={label}
            className={`flex flex-col items-center justify-center gap-1 rounded-md border bg-surface-secondary p-2 text-[10px] text-text-secondary transition-colors disabled:opacity-50 ${
              selected ? 'border-primary ring-2 ring-primary' : 'border-border hover:bg-hover'
            }`}
          >
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-md ${selected ? activeClass : ''}`}
            >
              <Icon size={15} />
            </span>
            <span className="w-full truncate text-center">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
