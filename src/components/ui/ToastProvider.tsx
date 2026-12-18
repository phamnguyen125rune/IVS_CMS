'use client';

import * as React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastOptions {
  type?: ToastType;
  title?: string;
  message: string;
  duration?: number;
}

interface ToastItem {
  id: string;
  type: ToastType;
  title?: string;
  message: string;
}

interface ToastContextValue {
  show: (options: ToastOptions) => string;
  success: (message: string, title?: string) => string;
  error: (message: string, title?: string) => string;
  warning: (message: string, title?: string) => string;
  info: (message: string, title?: string) => string;
  dismiss: (id: string) => void;
}

const DEFAULT_DURATION_MS = 3500;

const ToastContext = React.createContext<ToastContextValue | undefined>(undefined);

const TOAST_STYLES: Record<ToastType, { container: string; iconColor: string; Icon: typeof Info }> =
  {
    success: {
      container: 'border-success/30 bg-surface',
      iconColor: 'text-success',
      Icon: CheckCircle2,
    },
    error: {
      container: 'border-error/30 bg-surface',
      iconColor: 'text-error',
      Icon: AlertCircle,
    },
    warning: {
      container: 'border-warning/30 bg-surface',
      iconColor: 'text-warning',
      Icon: AlertTriangle,
    },
    info: {
      container: 'border-info/30 bg-surface',
      iconColor: 'text-info',
      Icon: Info,
    },
  };

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);
  const timersRef = React.useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = React.useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  React.useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const show = React.useCallback(
    ({ type = 'info', title, message, duration = DEFAULT_DURATION_MS }: ToastOptions) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [...prev, { id, type, title, message }]);

      if (duration > 0) {
        const timer = setTimeout(() => {
          dismiss(id);
        }, duration);
        timersRef.current.set(id, timer);
      }

      return id;
    },
    [dismiss]
  );

  const value = React.useMemo<ToastContextValue>(
    () => ({
      show,
      success: (message, title) => show({ type: 'success', title, message }),
      error: (message, title) => show({ type: 'error', title, message }),
      warning: (message, title) => show({ type: 'warning', title, message }),
      info: (message, title) => show({ type: 'info', title, message }),
      dismiss,
    }),
    [show, dismiss]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}

      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="pointer-events-none fixed right-4 bottom-4 z-[60] flex w-full max-w-sm flex-col gap-2.5"
        >
          {toasts.map((item) => {
            const { container, iconColor, Icon } = TOAST_STYLES[item.type];
            return (
              <div
                key={item.id}
                role={item.type === 'error' ? 'alert' : 'status'}
                className={[
                  'pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 text-text shadow-lg',
                  container,
                ].join(' ')}
              >
                <Icon className={['mt-0.5 h-5 w-5 shrink-0', iconColor].join(' ')} />
                <div className="min-w-0 flex-1">
                  {item.title && <p className="text-sm font-semibold text-text">{item.title}</p>}
                  <p className="text-sm text-text-secondary">{item.message}</p>
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  aria-label="Đóng thông báo"
                  className="rounded-lg p-1 text-text-muted transition-colors hover:bg-hover hover:text-text"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = React.useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used inside ToastProvider');
  }
  return context;
}
