import * as React from 'react';

export type SkeletonVariant = 'text' | 'block' | 'circle';

export interface SkeletonProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: SkeletonVariant;
  inline?: boolean;
}

const VARIANT_CLASSES: Record<SkeletonVariant, string> = {
  text: 'rounded-sm',
  block: 'rounded-lg',
  circle: 'rounded-full',
};

export function Skeleton({
  variant = 'text',
  inline = false,
  className = '',
  'aria-hidden': ariaHidden = true,
  ...props
}: SkeletonProps) {
  return (
    <span
      aria-hidden={ariaHidden}
      className={[
        inline ? 'inline-block' : 'block',
        'max-w-full animate-pulse bg-surface-tertiary',
        VARIANT_CLASSES[variant],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    />
  );
}

export interface SkeletonGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  label?: string;
}

export function SkeletonGroup({
  label = 'Đang tải dữ liệu...',
  children,
  ...props
}: SkeletonGroupProps) {
  return (
    <div role="status" aria-busy="true" aria-live="polite" {...props}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

export default Skeleton;
