'use client';

import { useState } from 'react';
import { Eye, Monitor, Smartphone, Tablet } from 'lucide-react';
import type { AboutPageData } from '@/types/about.type';
import AboutView from '../client/AboutView';

type ViewportMode = 'desktop' | 'tablet' | 'mobile';

const VIEWPORT_WIDTH_CLASS: Record<ViewportMode, string> = {
  desktop: 'w-full',
  tablet: 'w-[768px] max-w-full',
  mobile: 'w-[390px] max-w-full',
};

interface AboutPreviewPaneProps {
  data: AboutPageData;
}

export default function AboutPreviewPane({ data }: AboutPreviewPaneProps) {
  const [viewport, setViewport] = useState<ViewportMode>('desktop');

  return (
    <div className="sticky top-4 flex h-[calc(100vh-190px)] min-h-[500px] flex-col overflow-hidden rounded-2xl border border-border bg-surface-secondary">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border bg-surface px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-text">
          <Eye size={14} className="text-primary" />
          <span>Xem trước trực tiếp</span>
        </div>

        <div className="inline-flex items-center rounded-xl border border-border bg-surface-secondary p-0.5">
          {(
            [
              { key: 'desktop', icon: Monitor, title: 'Desktop (100%)' },
              { key: 'tablet', icon: Tablet, title: 'Tablet (768px)' },
              { key: 'mobile', icon: Smartphone, title: 'Mobile (390px)' },
            ] as const
          ).map(({ key, icon: Icon, title }) => (
            <button
              key={key}
              type="button"
              title={title}
              onClick={() => setViewport(key)}
              className={`rounded-lg p-1.5 transition-colors ${
                viewport === key
                  ? 'bg-primary-light text-primary-text'
                  : 'text-text-muted hover:text-text'
              }`}
            >
              <Icon size={14} />
            </button>
          ))}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-x-auto overflow-y-auto p-3">
        <div
          className={`${VIEWPORT_WIDTH_CLASS[viewport]} mx-auto rounded-xl border border-border bg-background shadow-sm transition-all`}
        >
          <AboutView data={data} isPreview />
        </div>
      </div>
    </div>
  );
}
