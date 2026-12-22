'use client';

import { ArrowDown, ArrowUp } from 'lucide-react';

interface ReorderButtonsProps {
  index: number;
  total: number;
  disabled?: boolean;
  onMove: (from: number, to: number) => void;
}

export default function ReorderButtons({
  index,
  total,
  disabled = false,
  onMove,
}: ReorderButtonsProps) {
  return (
    <div className="inline-flex items-center gap-1">
      <button
        type="button"
        onClick={() => onMove(index, index - 1)}
        disabled={disabled || index === 0}
        title="Di chuyển lên"
        className="rounded-lg border border-border p-1.5 text-text-secondary transition-colors hover:bg-hover disabled:cursor-not-allowed disabled:opacity-35"
      >
        <ArrowUp size={14} />
      </button>
      <button
        type="button"
        onClick={() => onMove(index, index + 1)}
        disabled={disabled || index >= total - 1}
        title="Di chuyển xuống"
        className="rounded-lg border border-border p-1.5 text-text-secondary transition-colors hover:bg-hover disabled:cursor-not-allowed disabled:opacity-35"
      >
        <ArrowDown size={14} />
      </button>
    </div>
  );
}
