'use client';

import { useEffect, useRef, useState } from 'react';
import { Eye, Laptop, Maximize2, Minimize2, Smartphone, Tablet, X } from 'lucide-react';
import type { Banner } from '@/types/banner.type';
import type { HomeContentState } from '@/types/home-setting.type';
import type { ResPostListDTO } from '@/types/post.type';
import type { GeneralInfo } from '@/types/setting.type';
import HomeView from '@/features/client/home/HomeView';

const PRESETS = [
  { key: 'desktop', width: 1280, icon: Laptop, title: 'Máy tính (1280px)' },
  { key: 'tablet', width: 768, icon: Tablet, title: 'Máy tính bảng (768px)' },
  { key: 'mobile', width: 390, icon: Smartphone, title: 'Điện thoại (390px)' },
] as const;

const MIN_WIDTH = 360;
const MAX_WIDTH = 1440;
const PANE_PADDING = 44;

interface HomePreviewPaneProps {
  banners: Banner[];
  homeContent: HomeContentState;
  posts: ResPostListDTO[];
  generalInfo: GeneralInfo | null;
  scope: 'full' | 'hero';
  onScopeChange: (scope: 'full' | 'hero') => void;
  pinnedBanner?: Banner | null;
  onClearPinnedBanner?: () => void;
  activeSectionKey?: string | null;
}

export default function HomePreviewPane({
  banners,
  homeContent,
  posts,
  generalInfo,
  scope,
  onScopeChange,
  pinnedBanner = null,
  onClearPinnedBanner,
  activeSectionKey = null,
}: HomePreviewPaneProps) {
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
  }, [banners, homeContent, posts, generalInfo, targetWidth, scope, pinnedBanner]);

  // Smoothly scroll preview pane to the section currently being edited in Tab 2
  useEffect(() => {
    if (scope !== 'full' || !activeSectionKey) return;
    const contentEl = contentRef.current;
    const scrollEl = scrollRef.current;
    if (!contentEl || !scrollEl) return;

    const target = contentEl.querySelector<HTMLElement>(
      `[data-home-section="${CSS.escape(activeSectionKey)}"]`
    );
    if (!target) return;

    const rawScale = containerWidth > 0 ? Math.min(1, containerWidth / targetWidth) : 1;
    const scale = fitMode ? rawScale : 1;
    scrollEl.scrollTo({
      top: Math.max(0, target.offsetTop * scale - 16),
      behavior: 'smooth',
    });
  }, [activeSectionKey, scope, containerWidth, targetWidth, fitMode]);

  const rawScale = containerWidth > 0 ? Math.min(1, containerWidth / targetWidth) : 1;
  const scale = fitMode ? rawScale : 1;
  const scaledWidth = Math.round(targetWidth * scale);
  const scaledHeight = contentHeight > 0 ? Math.round(contentHeight * scale) : undefined;
  const scalePercent = Math.round(scale * 100);
  const isMobileViewport = targetWidth <= 540;

  return (
    <div className="sticky top-4 flex h-[calc(100vh-190px)] min-h-[520px] flex-col overflow-hidden rounded-lg border border-border bg-surface-secondary">
      {/* Toolbar */}
      <div className="shrink-0 space-y-2 border-b border-border bg-surface px-3 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-text">
            <Eye size={14} className="text-primary" />
            <span>Xem trước</span>
            <span className="rounded-md bg-surface-tertiary px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-text-secondary">
              {targetWidth}px · {scalePercent}%
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Scope toggle: Hero only vs Full homepage */}
            <div className="inline-flex items-center rounded-md border border-border bg-surface-secondary p-0.5 text-[11px] font-medium">
              <button
                type="button"
                onClick={() => onScopeChange('hero')}
                className={`rounded-sm px-2 py-1 transition-colors ${
                  scope === 'hero'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-text-muted hover:text-text'
                }`}
              >
                Chỉ Hero
              </button>
              <button
                type="button"
                onClick={() => onScopeChange('full')}
                className={`rounded-sm px-2 py-1 transition-colors ${
                  scope === 'full'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-text-muted hover:text-text'
                }`}
              >
                Toàn trang
              </button>
            </div>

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
        </div>

        {/* Custom width slider */}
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

        {/* Pinned banner indicator */}
        {pinnedBanner && (
          <div className="flex items-center justify-between gap-2 rounded-md border border-primary/30 bg-primary-light px-2.5 py-1.5 text-[11px] text-primary-text">
            <span className="truncate font-medium">
              Đang xem riêng banner: <strong>{pinnedBanner.title}</strong>
            </span>
            {onClearPinnedBanner && (
              <button
                type="button"
                onClick={onClearPinnedBanner}
                className="inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 font-semibold hover:bg-white/50"
                title="Quay lại xem slider đầy đủ"
              >
                <X size={12} />
                Slider
              </button>
            )}
          </div>
        )}
      </div>

      {/* Scrollable scaled viewport */}
      <div
        ref={scrollRef}
        className={`min-h-0 flex-1 overflow-y-auto p-3 ${
          fitMode ? 'overflow-x-hidden' : 'overflow-x-auto'
        }`}
      >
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
            <HomeView
              banners={banners}
              homeContent={homeContent}
              posts={posts}
              generalInfo={generalInfo}
              isPreview
              previewScope={scope}
              pinnedBanner={pinnedBanner}
              isMobileViewport={isMobileViewport}
              activeSectionKey={activeSectionKey}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
