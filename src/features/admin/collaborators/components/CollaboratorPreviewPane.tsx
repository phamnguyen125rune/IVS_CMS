'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Image as ImageIcon,
  Laptop,
  Maximize2,
  Minimize2,
  Monitor,
  Smartphone,
  Tablet,
} from 'lucide-react';

import type { CollaboratorPageData } from '@/services/collaborator.service';
import CollaboratorView from '@/features/client/customers/CollaboratorView';

const PRESETS = [
  { width: 1440, icon: Monitor, title: 'Màn lớn (1440px)' },
  { width: 1280, icon: Laptop, title: 'Máy tính (1280px)' },
  { width: 768, icon: Tablet, title: 'Máy tính bảng (768px)' },
  { width: 390, icon: Smartphone, title: 'Điện thoại (390px)' },
];

const MIN_WIDTH = 360;
const MAX_WIDTH = 1440;
const PANE_PADDING = 24;

interface Props {
  data: CollaboratorPageData;
}

export default function CollaboratorPreviewPane({ data }: Props) {
  const [targetWidth, setTargetWidth] = useState(1280);
  const [fitMode, setFitMode] = useState(true);
  const [containerWidth, setContainerWidth] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);

  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;

    const update = () => {
      setContainerWidth(Math.max(0, element.clientWidth - PANE_PADDING));
    };

    update();

    const observer = new ResizeObserver(update);
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const element = contentRef.current;
    if (!element) return;

    const update = () => {
      setContentHeight(element.scrollHeight);
    };

    update();

    const observer = new ResizeObserver(update);
    observer.observe(element);

    return () => observer.disconnect();
  }, [data, targetWidth]);

  const rawScale = containerWidth > 0 ? Math.min(1, containerWidth / targetWidth) : 1;

  const scale = fitMode ? rawScale : 1;
  const scaledWidth = Math.round(targetWidth * scale);

  const scaledHeight = contentHeight > 0 ? Math.round(contentHeight * scale) : undefined;

  const scalePercent = Math.round(scale * 100);

  return (
    <div className="sticky top-4 flex h-[calc(100vh-190px)] min-h-[520px] flex-col overflow-hidden rounded-2xl border border-border bg-surface-secondary">
      <div className="shrink-0 space-y-2 border-b border-border bg-surface px-3 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-text">
            <ImageIcon size={14} className="text-primary" />

            <span>Xem trước</span>

            <span className="rounded-md bg-surface-tertiary px-1.5 py-0.5 text-[11px] font-medium text-text-secondary">
              {targetWidth}px · {scalePercent}%
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="inline-flex items-center rounded-xl border border-border bg-surface-secondary p-0.5">
              {PRESETS.map(({ width, icon: Icon, title }) => (
                <button
                  key={width}
                  type="button"
                  title={title}
                  onClick={() => setTargetWidth(width)}
                  className={`rounded-lg p-1.5 transition-colors ${
                    targetWidth === width
                      ? 'bg-primary-light text-primary-text'
                      : 'text-text-muted hover:text-text'
                  }`}
                >
                  <Icon size={14} />
                </button>
              ))}
            </div>

            <button
              type="button"
              title={fitMode ? 'Xem tỷ lệ thật (100%)' : 'Thu vừa khung'}
              onClick={() => setFitMode((value) => !value)}
              className={`rounded-lg border p-1.5 transition-colors ${
                fitMode
                  ? 'border-primary bg-primary-light text-primary-text'
                  : 'border-border bg-surface-secondary text-text-muted hover:text-text'
              }`}
            >
              {fitMode ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] text-text-muted">{MIN_WIDTH}</span>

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

          <span className="text-[11px] text-text-muted">{MAX_WIDTH}</span>
        </div>
      </div>

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-auto p-3">
        <div
          className="relative mx-auto overflow-hidden rounded-xl border border-border bg-background shadow-sm"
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
              containerType: 'inline-size',
            }}
          >
            <CollaboratorView data={data} isPreview />
          </div>
        </div>
      </div>
    </div>
  );
}
