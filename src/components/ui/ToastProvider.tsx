'use client';

import * as React from 'react';
import NotificationDialog from './NotificationDialog';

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
  duration: number;
}

interface ToastContextValue {
  show: (options: ToastOptions) => string;
  success: (message: string, title?: string) => string;
  error: (message: string, title?: string) => string;
  warning: (message: string, title?: string) => string;
  info: (message: string, title?: string) => string;
  dismiss: (id: string) => void;
}

const DEFAULT_DURATION_MS = 5000;

const ToastContext = React.createContext<ToastContextValue | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);

  const dismiss = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const dismissCurrent = React.useCallback(() => {
    setToasts((prev) => prev.slice(1));
  }, []);

  const show = React.useCallback(
    ({ type = 'info', title, message, duration = DEFAULT_DURATION_MS }: ToastOptions) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts([{ id, type, title, message, duration }]);
      return id;
    },
    []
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

      {toasts[0] && (
        <NotificationDialog
          key={toasts[0].id}
          open
          onClose={dismissCurrent}
          type={toasts[0].type}
          title={toasts[0].title}
          message={toasts[0].message}
          duration={toasts[0].duration}
        />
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
