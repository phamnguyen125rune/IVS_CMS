import * as React from 'react';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
  requiredMark?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, error, hint, requiredMark, required, id, className = '', rows = 3, ...props },
  ref
) {
  const generatedId = React.useId();
  const textareaId = id || generatedId;
  const showRequired = Boolean(requiredMark ?? required);

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={textareaId} className="mb-1.5 block text-sm font-medium text-text">
          {label}
          {showRequired && (
            <span className="ml-1 text-error" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      <textarea
        ref={ref}
        id={textareaId}
        rows={rows}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${textareaId}-error` : hint ? `${textareaId}-hint` : undefined}
        className={[
          'w-full rounded-xl border bg-surface px-3.5 py-2 text-sm text-text',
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
        <p id={`${textareaId}-error`} className="mt-1.5 text-xs text-error" role="alert">
          {error}
        </p>
      )}

      {!error && hint && (
        <p id={`${textareaId}-hint`} className="mt-1.5 text-xs text-text-muted">
          {hint}
        </p>
      )}
    </div>
  );
});

export default Textarea;
