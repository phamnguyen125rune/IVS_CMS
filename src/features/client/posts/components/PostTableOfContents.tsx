'use client';

import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { slugify } from '@/features/posts/shared/utils/slug';

interface TocItem {
  id: string;
  text: string;
  level: 2 | 3;
  numberLabel: string;
}

interface PostTableOfContentsProps {
  contentSelector?: string;
}

function toSlug(text: string, index: number): string {
  const base = slugify(text);
  return base ? `${base}-${index}` : `section-${index}`;
}

export default function PostTableOfContents({
  contentSelector = '.content-html',
}: PostTableOfContentsProps) {
  const [items, setItems] = useState<TocItem[]>([]);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const container = document.querySelector(contentSelector);
    if (!container) return;

    const buildToc = () => {
      const headings = Array.from(container.querySelectorAll('h2, h3'));
      if (headings.length === 0) {
        setItems([]);
        return;
      }

      let h2Count = 0;
      let h3Count = 0;

      const tocItems: TocItem[] = headings.map((el, index) => {
        const text = (el.textContent || '').trim();
        const id = el.id || toSlug(text, index + 1);
        if (!el.id) {
          el.id = id;
        }
        (el as HTMLElement).style.scrollMarginTop = '96px';

        const level: 2 | 3 = el.tagName === 'H3' ? 3 : 2;
        if (level === 2) {
          h2Count += 1;
          h3Count = 0;
        } else {
          h3Count += 1;
        }

        const numberLabel = level === 2 ? `${h2Count}.` : `${Math.max(h2Count, 1)}.${h3Count}.`;

        return {
          id,
          text,
          level,
          numberLabel,
        };
      });

      setItems(tocItems);
    };

    buildToc();

    const observer = new MutationObserver(buildToc);
    observer.observe(container, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [contentSelector]);

  if (items.length === 0) return null;

  const handleClick = (id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <nav
      aria-label="Mục lục bài viết"
      className="mb-6 rounded-xl border border-border bg-surface-secondary p-5"
    >
      <div className="flex items-center justify-between">
        <h2 className="font-display text-base font-bold text-text">Mục lục</h2>
        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
        >
          {collapsed ? (
            <>
              Hiện <ChevronDown size={14} />
            </>
          ) : (
            <>
              Ẩn <ChevronUp size={14} />
            </>
          )}
        </button>
      </div>

      {!collapsed && (
        <ul className="mt-3 space-y-2 text-sm">
          {items.map((item) => (
            <li key={item.id} className={item.level === 3 ? 'pl-5' : ''}>
              <button
                type="button"
                onClick={() => handleClick(item.id)}
                className="text-left text-blue-600 hover:underline"
              >
                {item.numberLabel} {item.text}
              </button>
            </li>
          ))}
        </ul>
      )}
    </nav>
  );
}
