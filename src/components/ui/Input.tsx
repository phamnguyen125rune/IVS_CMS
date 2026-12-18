import * as React from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  requiredMark?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, hint, requiredMark, required, id, className = '', ...props },
  ref
) {
  const generatedId = React.useId();
  const inputId = id || generatedId;
  const showRequired = Boolean(requiredMark ?? required);

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-text">
          {label}
          {showRequired && (
            <span className="ml-1 text-error" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      <input
        ref={ref}
        id={inputId}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
        className={[
          'h-10 w-full rounded-xl border bg-surface px-3.5 text-sm text-text',
          'placeholder:text-text-placeholder transition-colors',
          'focus:outline-none focus:ring-2',
          'disabled:cursor-not-allowed disabled:bg-surface-tertiary disabled:opacity-60',
          error
            ? 'border-error focus:border-error focus:ring-error/25'
            : 'border-border focus:border-primary focus:ring-primary/20',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...props}
      />

      {error && (
        <p id={`${inputId}-error`} className="mt-1.5 text-xs text-error" role="alert">
          {error}
        </p>
      )}

      {!error && hint && (
        <p id={`${inputId}-hint`} className="mt-1.5 text-xs text-text-muted">
          {hint}
        </p>
      )}
    </div>
  );
});

export default Input;
