'use client';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from './ThemeProvider';

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Chuyển đổi giao diện sáng tối"
      title={isDark ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'}
      className="
        relative
        flex
        h-9
        w-9
        shrink-0
        cursor-pointer
        items-center
        justify-center
        overflow-hidden
        rounded-lg
        p-2
        transition-[background-color,color,transform]
        duration-200
        hover:bg-[var(--hover)]
        hover:text-[var(--primary)]
        active:scale-95
      "
      style={{
        color: 'var(--text)',
      }}
    >
      <span className="relative flex h-[18px] w-[18px] items-center justify-center">
        <Moon
          size={18}
          aria-hidden="true"
          data-theme-icon=""
          className={`absolute transition-all duration-300 ease-out motion-reduce:transition-none ${
            isDark ? '-rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100'
          }`}
        />
        <Sun
          size={18}
          aria-hidden="true"
          data-theme-icon=""
          className={`absolute transition-all duration-300 ease-out motion-reduce:transition-none ${
            isDark ? 'rotate-0 scale-100 opacity-100' : 'rotate-90 scale-0 opacity-0'
          }`}
        />
      </span>
    </button>
  );
}
