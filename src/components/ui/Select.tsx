import * as React from 'react';

export interface SelectOption {
  value: string | number;
  label: string;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  hint?: string;
  options?: SelectOption[];
  requiredMark?: boolean;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, error, hint, options, requiredMark, required, id, className = '', children, ...props },
  ref
) {
  const generatedId = React.useId();
  const selectId = id || generatedId;
  const showRequired = Boolean(requiredMark ?? required);

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={selectId} className="mb-1.5 block text-sm font-medium text-text">
          {label}
          {showRequired && (
            <span className="ml-1 text-error" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      <select
        ref={ref}
        id={selectId}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${selectId}-error` : hint ? `${selectId}-hint` : undefined}
        className={[
          'h-10 w-full rounded-xl border bg-surface px-3.5 text-sm text-text',
          'transition-colors focus:outline-none focus:ring-2',
          'disabled:cursor-not-allowed disabled:bg-surface-tertiary disabled:opacity-60',
          error
            ? 'border-error focus:border-error focus:ring-error/25'
            : 'border-border focus:border-primary focus:ring-primary/20',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...props}
      >
        {options
          ? options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))
          : children}
      </select>

      {error && (
        <p id={`${selectId}-error`} className="mt-1.5 text-xs text-error" role="alert">
          {error}
        </p>
      )}

      {!error && hint && (
        <p id={`${selectId}-hint`} className="mt-1.5 text-xs text-text-muted">
          {hint}
        </p>
      )}
    </div>
  );
});

export default Select;
