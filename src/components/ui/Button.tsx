import * as React from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'compact' | 'compact-sm';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-primary-foreground hover:bg-primary-hover shadow-sm focus-visible:ring-primary/40',
  secondary:
    'bg-surface-tertiary text-text hover:bg-hover border border-border focus-visible:ring-border-strong',
  outline:
    'bg-transparent text-text border border-border hover:bg-hover focus-visible:ring-primary/30',
  danger: 'bg-error text-white hover:opacity-90 shadow-sm focus-visible:ring-error/40',
  ghost: 'bg-transparent text-text-secondary hover:bg-hover hover:text-text',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5 rounded-lg',
  md: 'h-10 px-4 text-sm gap-2 rounded-xl',
  lg: 'h-11 px-5 text-base gap-2 rounded-xl',
  compact: 'h-9 px-[14.4px] text-sm gap-[6px] rounded-lg',
  'compact-sm': 'h-[28.8px] px-[10.8px] text-xs gap-[5.4px] rounded-md',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    loading = false,
    fullWidth = false,
    disabled,
    type = 'button',
    className = '',
    children,
    ...props
  },
  ref
) {
  const isDisabled = Boolean(disabled || loading);

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      className={[
        'inline-flex items-center justify-center font-medium transition-colors',
        'focus-visible:outline-none focus-visible:ring-2',
        'disabled:pointer-events-none disabled:opacity-50',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {loading && (
        <Loader2
          className={`shrink-0 animate-spin ${
            size === 'compact' ? 'h-3.5 w-3.5' : size === 'compact-sm' ? 'h-3 w-3' : 'h-4 w-4'
          }`}
          aria-hidden="true"
        />
      )}
      {children}
    </button>
  );
});

export default Button;
