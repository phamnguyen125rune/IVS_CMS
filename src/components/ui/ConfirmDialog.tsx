'use client';

import * as React from 'react';
import { AlertTriangle } from 'lucide-react';
import Button from './Button';
import type { ButtonSize } from './Button';
import Modal from './Modal';

export interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title?: React.ReactNode;
  message?: React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
  loading?: boolean;
  buttonSize?: ButtonSize;
  confirmButtonStyle?: React.CSSProperties;
  cancelButtonStyle?: React.CSSProperties;
  children?: React.ReactNode;
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = 'Xác nhận thao tác',
  message = 'Bạn có chắc chắn muốn thực hiện hành động này?',
  confirmText = 'Xác nhận',
  cancelText = 'Hủy',
  danger = false,
  loading = false,
  buttonSize = 'md',
  confirmButtonStyle,
  cancelButtonStyle,
  children,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onClose={loading ? () => undefined : onClose}
      closeOnBackdrop={!loading}
      closeOnEsc={!loading}
      size="sm"
      title={
        <span className="flex items-center gap-2.5">
          {danger && (
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-error-light text-error">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            </span>
          )}
          <span>{title}</span>
        </span>
      }
      footer={
        <>
          <Button
            variant="outline"
            size={buttonSize}
            onClick={onClose}
            disabled={loading}
            style={cancelButtonStyle}
          >
            {cancelText}
          </Button>
          <Button
            variant={danger ? 'danger' : 'primary'}
            size={buttonSize}
            onClick={onConfirm}
            loading={loading}
            style={confirmButtonStyle}
          >
            {confirmText}
          </Button>
        </>
      }
    >
      <div className="text-sm leading-relaxed text-text-secondary">{children ?? message}</div>
    </Modal>
  );
}

export default ConfirmDialog;
