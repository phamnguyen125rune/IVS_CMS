'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Eye,
  Laptop,
  Maximize2,
  Minimize2,
  Monitor,
  Smartphone,
  Tablet,
} from 'lucide-react';
import type { LegalDocumentData } from '@/types/legal-document.type';
import LegalPageView from '@/features/client/legal/LegalPageView';

const PRESETS = [
  { width: 1440, icon: Monitor, title: 'Desktop 1440px' },
  { width: 1280, icon: Laptop, title: 'Desktop 1280px' },
  { width: 768, icon: Tablet, title: 'Tablet 768px' },
  { width: 390, icon: Smartphone, title: 'Mobile 390px' },
] as const;

const MIN_WIDTH = 360;
const MAX_WIDTH = 1440;

interface LegalDocumentPreviewPaneProps {
  document: LegalDocumentData;
}

export default function LegalDocumentPreviewPane({
  document,
}: LegalDocumentPreviewPaneProps) {
  const [targetWidth, setTargetWidth] = useState(1280);
  const [fitMode, setFitMode] = useState(true);
  const [containerWidth, setContainerWidth] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scrollElement = scrollRef.current;
    if (!scrollElement) return;
    const update = () => setContainerWidth(Math.max(0, scrollElement.clientWidth - 24));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(scrollElement);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const contentElement = contentRef.current;
    if (!contentElement) return;
    const update = () => setContentHeight(contentElement.scrollHeight);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(contentElement);
    return () => observer.disconnect();
  }, [document, targetWidth]);

  const rawScale = containerWidth > 0 ? Math.min(1, containerWidth / targetWidth) : 1;
  const scale = fitMode ? rawScale : 1;
  const scaledWidth = Math.round(targetWidth * scale);
  const scaledHeight = contentHeight > 0 ? Math.round(contentHeight * scale) : undefined;

  return (
    <div className="sticky top-4 flex h-[calc(100vh-190px)] min-h-[520px] flex-col overflow-hidden rounded-2xl border border-border bg-surface-secondary">
      <div className="shrink-0 space-y-2 border-b border-border bg-surface px-3 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-text">
            <Eye size={14} className="text-primary" />
            <span>Xem trước</span>
            <span className="rounded-md bg-surface-tertiary px-1.5 py-0.5 text-[11px] font-medium text-text-secondary">
              {targetWidth}px · {Math.round(scale * 100)}%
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
            onChange={(event) => setTargetWidth(Number(event.target.value))}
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
            }}
          >
            <LegalPageView document={document} isPreview />
          </div>
        </div>
      </div>
    </div>
  );
}
