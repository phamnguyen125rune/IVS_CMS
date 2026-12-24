'use client';

import * as React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import Button from './Button';
import Modal from './Modal';

export type NotificationType = 'success' | 'error' | 'warning' | 'info';

export interface NotificationDialogProps {
  open: boolean;
  onClose: () => void;
  message: React.ReactNode;
  title?: React.ReactNode;
  type?: NotificationType;
  duration?: number;
  closeText?: string;
}

const NOTIFICATION_STYLES: Record<
  NotificationType,
  { title: string; iconClass: string; Icon: typeof Info; buttonVariant: 'primary' | 'danger' }
> = {
  success: {
    title: 'Thành công',
    iconClass: 'text-success',
    Icon: CheckCircle2,
    buttonVariant: 'primary',
  },
  error: {
    title: 'Có lỗi xảy ra',
    iconClass: 'text-error',
    Icon: AlertCircle,
    buttonVariant: 'danger',
  },
  warning: {
    title: 'Cần chú ý',
    iconClass: 'text-warning',
    Icon: AlertTriangle,
    buttonVariant: 'primary',
  },
  info: {
    title: 'Thông báo',
    iconClass: 'text-info',
    Icon: Info,
    buttonVariant: 'primary',
  },
};

export function NotificationDialog({
  open,
  onClose,
  message,
  title,
  type = 'info',
  duration = 5000,
  closeText = 'Đóng',
}: NotificationDialogProps) {
  const { Icon, iconClass, title: defaultTitle, buttonVariant } = NOTIFICATION_STYLES[type];

  React.useEffect(() => {
    if (!open || duration <= 0) return;

    const timeoutId = window.setTimeout(onClose, duration);
    return () => window.clearTimeout(timeoutId);
  }, [duration, onClose, open]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title={
        <span className="flex items-center gap-3">
          <Icon className={`h-7 w-7 shrink-0 ${iconClass}`} aria-hidden="true" />
          <span className="text-xl font-bold">{title ?? defaultTitle}</span>
        </span>
      }
      footer={
        <Button variant={buttonVariant} onClick={onClose}>
          {closeText}
        </Button>
      }
    >
      <div
        role={type === 'error' ? 'alert' : 'status'}
        aria-live={type === 'error' ? 'assertive' : 'polite'}
        className="py-2 text-lg leading-relaxed text-text-secondary whitespace-pre-line"
      >
        {message}
      </div>
    </Modal>
  );
}

export default NotificationDialog;
