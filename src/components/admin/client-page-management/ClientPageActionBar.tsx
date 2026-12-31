'use client';

import type { CSSProperties, ReactNode } from 'react';
import {
  ExternalLink,
  PanelRightClose,
  PanelRightOpen,
  RefreshCw,
  RotateCcw,
  Save,
  type LucideIcon,
} from 'lucide-react';
import { LIST_BUTTON_STYLES } from '@/components/admin/list-management/button-colors';
import { LocalizedLink as Link } from '@/components/navigation/LocalizedLink';
import { Button, type ButtonVariant } from '@/components/ui/Button';

export interface ClientPageExtraAction {
  key: string;
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: ButtonVariant;
  style?: CSSProperties;
}

export interface ClientPageActionBarProps {
  isDirty?: boolean;
  dirtyLabel?: string;
  onSave?: () => void;
  saving?: boolean;
  saveLabel?: string;
  savingLabel?: string;
  saveDisabled?: boolean;
  onDiscard?: () => void;
  discardLabel?: string;
  showPreview?: boolean;
  onTogglePreview?: () => void;
  liveHref?: string;
  liveLabel?: string;
  onRefresh?: () => void;
  refreshing?: boolean;
  busy?: boolean;
  extraActions?: ClientPageExtraAction[];
  leftSlot?: ReactNode;
  className?: string;
}

/**
 * Thanh thao tác chuẩn ở đầu nội dung các trang quản lý Trang khách.
 * Đồng bộ kích thước compact, bo góc rounded-lg và bảng màu LIST_BUTTON_STYLES với ListActionBar.
 */
export function ClientPageActionBar({
  isDirty = false,
  dirtyLabel = 'Chưa lưu thay đổi',
  onSave,
  saving = false,
  saveLabel = 'Lưu',
  savingLabel = 'Đang lưu...',
  saveDisabled = false,
  onDiscard,
  discardLabel = 'Hủy',
  showPreview = false,
  onTogglePreview,
  liveHref,
  liveLabel = 'Xem trang thật',
  onRefresh,
  refreshing = false,
  busy = false,
  extraActions = [],
  leftSlot,
  className = '',
}: ClientPageActionBarProps) {
  return (
    <div
      className={['flex w-full flex-wrap items-center justify-between gap-2', className]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="flex flex-wrap items-center justify-start gap-2">
        {leftSlot}

        {onSave && (
          <Button
            variant="primary"
            size="compact"
            disabled={busy || saving || saveDisabled}
            loading={saving}
            style={LIST_BUTTON_STYLES.success}
            onClick={onSave}
          >
            {!saving && <Save size={14} aria-hidden="true" />}
            {saving ? savingLabel : saveLabel}
          </Button>
        )}

        {onDiscard && isDirty && (
          <Button
            variant="primary"
            size="compact"
            disabled={busy || saving}
            style={LIST_BUTTON_STYLES.secondary}
            onClick={onDiscard}
          >
            <RotateCcw size={14} aria-hidden="true" />
            {discardLabel}
          </Button>
        )}

        {extraActions.map(
          ({ key, label, icon: Icon, onClick, disabled, loading, variant, style }) => (
            <Button
              key={key}
              variant={variant ?? 'primary'}
              size="compact"
              disabled={busy || disabled}
              loading={loading}
              style={style}
              onClick={onClick}
            >
              {!loading && <Icon size={14} aria-hidden="true" />}
              {label}
            </Button>
          )
        )}

        {onTogglePreview && (
          <Button
            variant="primary"
            size="compact"
            disabled={busy}
            style={showPreview ? LIST_BUTTON_STYLES.blueGray : LIST_BUTTON_STYLES.purple}
            onClick={onTogglePreview}
          >
            {showPreview ? (
              <PanelRightClose size={14} aria-hidden="true" />
            ) : (
              <PanelRightOpen size={14} aria-hidden="true" />
            )}
            {showPreview ? 'Ẩn xem trước' : 'Hiện xem trước'}
          </Button>
        )}

        {liveHref && (
          <Link
            to={liveHref}
            target="_blank"
            style={LIST_BUTTON_STYLES.primary}
            className="inline-flex h-9 items-center gap-[6px] rounded-lg px-[14.4px] text-sm font-medium transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <ExternalLink size={14} aria-hidden="true" />
            {liveLabel}
          </Link>
        )}

        {onRefresh && (
          <Button
            variant="primary"
            size="compact"
            disabled={busy || refreshing}
            style={LIST_BUTTON_STYLES.info}
            onClick={onRefresh}
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} aria-hidden="true" />
            Làm mới
          </Button>
        )}
      </div>

      {isDirty && (
        <span
          role="status"
          className="ml-auto inline-flex items-center gap-1.5 text-xs font-semibold text-warning"
        >
          <span className="h-2 w-2 rounded-full bg-warning" aria-hidden="true" />
          {dirtyLabel}
        </span>
      )}
    </div>
  );
}
