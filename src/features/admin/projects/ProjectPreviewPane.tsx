'use client';

/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Eye,
  FolderKanban,
  Laptop,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Monitor,
  Smartphone,
  Tablet,
} from 'lucide-react';
import { isSafeUrl } from '@/features/about/about.constants';
import type { ProjectDraft } from '@/types/project.type';
import ProjectDetailView from '@/features/client/projects/ProjectDetailView';

const PRESETS = [
  { key: 'wide', width: 1440, icon: Monitor, title: 'Màn lớn (1440px)' },
  { key: 'desktop', width: 1280, icon: Laptop, title: 'Máy tính (1280px)' },
  { key: 'tablet', width: 768, icon: Tablet, title: 'Máy tính bảng (768px)' },
  { key: 'mobile', width: 390, icon: Smartphone, title: 'Điện thoại (390px)' },
] as const;

const MIN_WIDTH = 360;
const MAX_WIDTH = 1440;
const PANE_PADDING = 24;

interface ProjectPreviewPaneProps {
  data: ProjectDraft;
}

export default function ProjectPreviewPane({ data }: ProjectPreviewPaneProps) {
  const [previewMode, setPreviewMode] = useState<'detail' | 'card'>('detail');
  const [targetWidth, setTargetWidth] = useState(1280);
  const [fitMode, setFitMode] = useState(true);
  const [containerWidth, setContainerWidth] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);

  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scrollEl = scrollRef.current;
    if (!scrollEl) return;

    const update = () => {
      const next = Math.max(0, scrollEl.clientWidth - PANE_PADDING);
      setContainerWidth((prev) => (prev === next ? prev : next));
    };
    update();

    const observer = new ResizeObserver(update);
    observer.observe(scrollEl);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const contentEl = contentRef.current;
    if (!contentEl) return;

    const update = () => {
      const next = contentEl.scrollHeight;
      setContentHeight((prev) => (prev === next ? prev : next));
    };
    update();

    const observer = new ResizeObserver(update);
    observer.observe(contentEl);
    return () => observer.disconnect();
  }, [data, targetWidth, previewMode]);

  const rawScale = containerWidth > 0 ? Math.min(1, containerWidth / targetWidth) : 1;
  const scale = fitMode ? rawScale : 1;
  const scaledWidth = Math.round(targetWidth * scale);
  const scaledHeight = contentHeight > 0 ? Math.round(contentHeight * scale) : undefined;
  const scalePercent = Math.round(scale * 100);

  return (
    <div className="sticky top-4 flex h-[calc(100vh-190px)] min-h-[520px] flex-col overflow-hidden rounded-lg border border-border bg-surface-secondary">
      <div className="shrink-0 space-y-2 border-b border-border bg-surface px-3 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <div className="inline-flex items-center rounded-md border border-border bg-surface-secondary p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setPreviewMode('detail')}
                className={`inline-flex items-center gap-1 rounded-sm px-2.5 py-1 transition-colors ${
                  previewMode === 'detail'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-text-muted hover:text-text'
                }`}
              >
                <Eye size={13} /> Chi tiết
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('card')}
                className={`inline-flex items-center gap-1 rounded-sm px-2.5 py-1 transition-colors ${
                  previewMode === 'card'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-text-muted hover:text-text'
                }`}
              >
                <LayoutGrid size={13} /> Thẻ Card
              </button>
            </div>
            {previewMode === 'detail' && (
              <span className="rounded-md bg-surface-tertiary px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-text-secondary">
                {targetWidth}px · {scalePercent}%
              </span>
            )}
          </div>

          {previewMode === 'detail' && (
            <div className="flex items-center gap-1.5">
              <div className="inline-flex items-center rounded-md border border-border bg-surface-secondary p-0.5">
                {PRESETS.map(({ key, width, icon: Icon, title }) => (
                  <button
                    key={key}
                    type="button"
                    title={title}
                    onClick={() => setTargetWidth(width)}
                    className={`rounded-sm p-1.5 transition-colors ${
                      targetWidth === width
                        ? 'bg-primary text-primary-foreground'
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
                onClick={() => setFitMode((v) => !v)}
                className={`rounded-md border p-1.5 transition-colors ${
                  fitMode
                    ? 'border-primary bg-primary-light text-primary-text'
                    : 'border-border bg-surface-secondary text-text-muted hover:text-text'
                }`}
              >
                {fitMode ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
              </button>
            </div>
          )}
        </div>

        {previewMode === 'detail' && (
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
        )}
      </div>

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-auto p-3 [scrollbar-gutter:stable]">
        {previewMode === 'card' ? (
          <div className="mx-auto max-w-xs py-6">
            <p className="mb-3 text-center text-xs text-text-muted">
              Xem trước cách hiển thị ngoài trang <strong>/du-an</strong>
            </p>
            <div
              className="group overflow-hidden rounded-2xl border shadow-sm"
              style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
            >
              <div
                className="relative aspect-video overflow-hidden"
                style={{ background: 'var(--surface-tertiary)' }}
              >
                {isSafeUrl(data.heroImageUrl) ? (
                  <img
                    src={data.heroImageUrl}
                    alt={data.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-text-muted">
                    <FolderKanban size={28} />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                <span className="absolute left-3 top-3 rounded-full bg-blue-600/90 px-2.5 py-1 text-xs font-semibold text-white">
                  {data.category || 'Lĩnh vực'}
                </span>
                {data.year && (
                  <span className="absolute right-3 top-3 font-mono text-xs text-white/80">
                    {data.year}
                  </span>
                )}
              </div>
              <div className="p-4">
                <h3
                  className="font-display mb-1 text-sm font-semibold leading-snug"
                  style={{ color: 'var(--text)' }}
                >
                  {data.title || 'Tiêu đề dự án'}
                </h3>
                {data.clientName && (
                  <p className="mb-2 text-xs" style={{ color: 'var(--text-placeholder)' }}>
                    {data.clientName}
                  </p>
                )}
                {data.summary && (
                  <p
                    className="line-clamp-2 text-xs leading-relaxed"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {data.summary}
                  </p>
                )}
                <div
                  className="mt-3 flex items-center gap-1 text-xs font-medium"
                  style={{ color: 'var(--primary)' }}
                >
                  Xem chi tiết <ArrowRight size={12} />
                </div>
              </div>
            </div>
          </div>
        ) : (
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
              <ProjectDetailView data={data} isPreview />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
