'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Eye, Laptop, Maximize2, Monitor, Minimize2, Smartphone, Tablet } from 'lucide-react';

const PRESETS = [
  { key: 'wide', width: 1440, icon: Monitor, title: 'Màn lớn (1440px)' },
  { key: 'desktop', width: 1280, icon: Laptop, title: 'Máy tính (1280px)' },
  { key: 'tablet', width: 768, icon: Tablet, title: 'Máy tính bảng (768px)' },
  { key: 'mobile', width: 390, icon: Smartphone, title: 'Điện thoại (390px)' },
] as const;

const MIN_WIDTH = 360;
const MAX_WIDTH = 1440;
const PANE_PADDING = 24;

export interface ClientPagePreviewPaneProps {
  title?: string;
  children: ReactNode;
  defaultWidth?: number;
  className?: string;
}

/**
 * Khung xem trước trực tiếp (co giãn theo kích thước thiết bị) dùng chung cho các trang quản lý Trang khách.
 * Feature truyền component view công khai (vd: <AboutView isPreview />) vào children.
 */
export function ClientPagePreviewPane({
  title = 'Xem trước',
  children,
  defaultWidth = 1280,
  className = '',
}: ClientPagePreviewPaneProps) {
  const [targetWidth, setTargetWidth] = useState(defaultWidth);
  const [fitMode, setFitMode] = useState(true);
  const [containerWidth, setContainerWidth] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);

  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scrollEl = scrollRef.current;
    if (!scrollEl) return;

    const update = () => {
      setContainerWidth(Math.max(0, scrollEl.clientWidth - PANE_PADDING));
    };
    update();

    const observer = new ResizeObserver(update);
    observer.observe(scrollEl);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const contentEl = contentRef.current;
    if (!contentEl) return;

    const update = () => setContentHeight(contentEl.scrollHeight);
    update();

    const observer = new ResizeObserver(update);
    observer.observe(contentEl);
    return () => observer.disconnect();
  }, [targetWidth]);

  const rawScale = containerWidth > 0 ? Math.min(1, containerWidth / targetWidth) : 1;
  const scale = fitMode ? rawScale : 1;
  const scaledWidth = Math.round(targetWidth * scale);
  const scaledHeight = contentHeight > 0 ? Math.round(contentHeight * scale) : undefined;
  const scalePercent = Math.round(scale * 100);

  return (
    <div
      className={[
        'sticky top-4 flex h-[calc(100vh-190px)] min-h-[520px] flex-col overflow-hidden rounded-lg border border-border bg-surface-secondary',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {/* Toolbar */}
      <div className="shrink-0 space-y-2 border-b border-border bg-surface px-3 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-text">
            <Eye size={14} className="text-primary" aria-hidden="true" />
            <span>{title}</span>
            <span className="rounded-md bg-surface-tertiary px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-text-secondary">
              {targetWidth}px · {scalePercent}%
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="inline-flex items-center rounded-md border border-border bg-surface-secondary p-0.5">
              {PRESETS.map(({ key, width, icon: Icon, title: presetTitle }) => (
                <button
                  key={key}
                  type="button"
                  title={presetTitle}
                  onClick={() => setTargetWidth(width)}
                  className={`rounded-sm p-1.5 transition-colors ${
                    targetWidth === width
                      ? 'bg-primary text-primary-foreground'
                      : 'text-text-muted hover:text-text'
                  }`}
                >
                  <Icon size={14} aria-hidden="true" />
                </button>
              ))}
            </div>

            <button
              type="button"
              title={fitMode ? 'Xem tỷ lệ thật (100%)' : 'Thu vừa khung'}
              onClick={() => setFitMode((v) => !v)}
              className={`rounded-md border p-1.5 transition-colors ${
                fitMode
                  ? 'border-primary bg-primary-light text-primary-text'
                  : 'border-border bg-surface-secondary text-text-muted hover:text-text'
              }`}
            >
              {fitMode ? (
                <Minimize2 size={14} aria-hidden="true" />
              ) : (
                <Maximize2 size={14} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] tabular-nums text-text-muted">{MIN_WIDTH}</span>
          <input
            type="range"
            min={MIN_WIDTH}
            max={MAX_WIDTH}
            step={10}
            value={targetWidth}
            onChange={(e) => setTargetWidth(Number(e.target.value))}
            aria-label="Chiều rộng khung xem trước"
            className="h-1.5 flex-1 cursor-pointer accent-primary"
          />
          <span className="text-[11px] tabular-nums text-text-muted">{MAX_WIDTH}</span>
        </div>
      </div>

      {/* Scrollable scaled viewport */}
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-auto p-3">
        <div
          className="relative mx-auto overflow-hidden rounded-md border border-border bg-background"
          style={{
            width: `${scaledWidth}px`,
            height: scaledHeight ? `${scaledHeight}px` : undefined,
          }}
        >
          <div
            ref={contentRef}
            style={{
              width: `${targetWidth}px`,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
            }}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
