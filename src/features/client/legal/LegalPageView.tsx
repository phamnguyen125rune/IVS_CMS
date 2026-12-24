'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle,
  ChevronDown,
  Copyright,
  Database,
  Eye,
  FileText,
  LockKeyhole,
  Mail,
  Scale,
  ShieldCheck,
  UserCheck,
  type LucideIcon,
} from 'lucide-react';
import type { LegalDocumentData, LegalDocumentHighlight } from '@/types/legal-document.type';

const HIGHLIGHT_ICONS: Record<LegalDocumentHighlight['icon'], LucideIcon> = {
  Database,
  LockKeyhole,
  UserCheck,
  Scale,
  Copyright,
  AlertCircle,
  FileText,
  CheckCircle,
  ShieldCheck,
  Eye,
};

interface LegalPageViewProps {
  document: LegalDocumentData;
  isPreview?: boolean;
}

export default function LegalPageView({ document, isPreview = false }: LegalPageViewProps) {
  const activeSections = useMemo(
    () =>
      document.sections
        .filter((section) => section.isActive)
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [document.sections]
  );
  const displayItems = useMemo(
    () =>
      [
        ...activeSections.map((section) => ({
          type: 'section' as const,
          id: section.id,
          displayOrder: section.displayOrder,
          section,
        })),
        ...(document.values.isActive
          ? [
              {
                type: 'values' as const,
                id: 'legal-values',
                displayOrder: document.values.displayOrder,
              },
            ]
          : []),
      ].sort(
        (left, right) =>
          left.displayOrder - right.displayOrder ||
          (left.type === 'values' ? -1 : right.type === 'values' ? 1 : 0)
      ),
    [activeSections, document.values.displayOrder, document.values.isActive]
  );
  const [expandedSections, setExpandedSections] = useState<string[]>(() =>
    activeSections.map((section) => section.id)
  );

  useEffect(() => {
    setExpandedSections(activeSections.map((section) => section.id));
  }, [activeSections]);

  useEffect(() => {
    if (isPreview) return;

    const previousTitle = window.document.title;
    const updatedTitle = document.seo.title || document.hero.title;
    window.document.title = updatedTitle;

    const updateMeta = (selector: string, attribute: 'content', value: string) => {
      if (!value) return () => undefined;
      const existing = window.document.head.querySelector<HTMLMetaElement>(selector);
      const element = existing ?? window.document.createElement('meta');
      const previousValue = existing?.getAttribute(attribute);
      if (!existing) {
        const [name, content] = selector.includes('[property=')
          ? ['property', selector.match(/\[property="([^"]+)"\]/)?.[1] || '']
          : ['name', selector.match(/\[name="([^"]+)"\]/)?.[1] || ''];
        element.setAttribute(name, content);
        window.document.head.appendChild(element);
      }
      element.setAttribute(attribute, value);
      return () => {
        if (existing) {
          if (previousValue === null) existing.removeAttribute(attribute);
          else if (previousValue !== undefined) existing.setAttribute(attribute, previousValue);
        } else {
          element.remove();
        }
      };
    };

    const cleanups = [
      updateMeta('meta[name="description"]', 'content', document.seo.description),
      updateMeta('meta[name="keywords"]', 'content', document.seo.keywords),
      updateMeta('meta[property="og:title"]', 'content', updatedTitle),
      updateMeta('meta[property="og:description"]', 'content', document.seo.description),
      updateMeta('meta[property="og:image"]', 'content', document.seo.ogImageUrl),
    ];

    return () => {
      window.document.title = previousTitle;
      cleanups.forEach((cleanup) => cleanup());
    };
  }, [document.hero.title, document.seo, isPreview]);

  const allExpanded = activeSections.every((section) => expandedSections.includes(section.id));
  const toggleSection = (id: string) => {
    setExpandedSections((current) =>
      current.includes(id) ? current.filter((sectionId) => sectionId !== id) : [...current, id]
    );
  };
  const toggleAllSections = () => {
    setExpandedSections(allExpanded ? [] : activeSections.map((section) => section.id));
  };
  const HeroIcon = document.kind === 'privacy' ? ShieldCheck : FileText;

  return (
    <main style={{ background: 'var(--background)' }}>
      <section
        className="py-16 lg:py-24"
        style={{
          background: `linear-gradient(
            135deg,
            var(--hero-start) 0%,
            var(--hero-middle) 100%
          )`,
        }}
      >
        <div className="mx-auto max-w-4xl px-6 text-center">
          <div
            className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl"
            style={{ background: 'var(--surface)', color: 'var(--primary)' }}
          >
            <HeroIcon size={32} />
          </div>
          <p
            className="mb-3 text-sm font-semibold uppercase tracking-widest"
            style={{ color: 'var(--primary)' }}
          >
            {document.hero.eyebrow}
          </p>
          <h1 className="mb-5 font-display text-4xl font-bold text-white lg:text-5xl">
            {document.hero.title}
          </h1>
          <p
            className="mx-auto max-w-2xl text-lg leading-relaxed"
            style={{ color: 'var(--dark-text-secondary)' }}
          >
            {document.hero.description}
          </p>
          <p className="mt-6 text-sm" style={{ color: 'var(--dark-text-secondary)' }}>
            Cập nhật lần cuối: {document.hero.lastUpdated}
          </p>
        </div>
      </section>

      <section className="pb-20">
        <div className="mx-auto max-w-4xl px-6">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p
                className="mb-2 text-sm font-semibold uppercase tracking-widest"
                style={{ color: 'var(--primary)' }}
              >
                {document.content.eyebrow}
              </p>
              <h2
                className="font-display text-2xl font-bold lg:text-3xl"
                style={{ color: 'var(--text)' }}
              >
                {document.content.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={toggleAllSections}
              className="text-left text-sm font-semibold transition-opacity hover:opacity-70 sm:text-right"
              style={{ color: 'var(--primary)' }}
            >
              {allExpanded ? 'Thu gọn tất cả' : 'Mở rộng tất cả'}
            </button>
          </div>

          <div className="space-y-3">
            {displayItems.map((item) => {
              if (item.type === 'values') {
                return (
                  <section
                    key={item.id}
                    className="scroll-mt-24 space-y-5 rounded-2xl border p-5 lg:p-6"
                    style={{
                      background:
                        document.values.bgStyle === 'surface'
                          ? 'var(--surface)'
                          : 'var(--background)',
                      borderColor: 'var(--border)',
                    }}
                  >
                    <div className="text-center">
                      {document.values.badge && (
                        <p
                          className="mb-2 text-sm font-semibold uppercase tracking-widest"
                          style={{ color: 'var(--primary)' }}
                        >
                          {document.values.badge}
                        </p>
                      )}
                      <h3
                        className="font-display text-xl font-bold lg:text-2xl"
                        style={{ color: 'var(--text)' }}
                      >
                        {document.values.title}
                      </h3>
                      {document.values.description && (
                        <p
                          className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {document.values.description}
                        </p>
                      )}
                    </div>
                    <div
                      className={`grid gap-4 ${
                        document.values.columns === 2
                          ? 'grid-cols-1 sm:grid-cols-2'
                          : document.values.columns === 4
                            ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4'
                            : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                      }`}
                    >
                      {[...document.highlights]
                        .filter((highlight) => highlight.isActive)
                        .sort((left, right) => left.displayOrder - right.displayOrder)
                        .map((highlight) => {
                          const Icon = HIGHLIGHT_ICONS[highlight.icon] ?? FileText;
                          return (
                            <article
                              key={highlight.id}
                              className="rounded-2xl border p-5"
                              style={{
                                background: 'var(--surface)',
                                borderColor: 'var(--border)',
                              }}
                            >
                              <div
                                className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl"
                                style={{
                                  background: 'var(--surface-tertiary)',
                                  color: highlight.iconColor,
                                }}
                              >
                                <Icon size={22} />
                              </div>
                              <h4
                                className="mb-2 font-display text-lg font-bold"
                                style={{ color: 'var(--text)' }}
                              >
                                {highlight.title}
                              </h4>
                              <p
                                className="text-sm leading-relaxed"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                {highlight.description}
                              </p>
                            </article>
                          );
                        })}
                    </div>
                  </section>
                );
              }

              const { section } = item;
              const isExpanded = expandedSections.includes(section.id);
              return (
                <article
                  key={section.id}
                  id={section.id}
                  className="scroll-mt-24 overflow-hidden rounded-2xl border"
                  style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
                >
                  <button
                    type="button"
                    onClick={() => toggleSection(section.id)}
                    aria-expanded={isExpanded}
                    aria-controls={`${section.id}-content`}
                    className="flex w-full items-center justify-between gap-4 p-5 text-left lg:p-6"
                  >
                    <span className="min-w-0">
                      <span
                        className="block font-display text-base font-bold lg:text-lg"
                        style={{ color: 'var(--text)' }}
                      >
                        {section.title}
                      </span>
                      <span className="mt-1 block text-sm" style={{ color: 'var(--text-muted)' }}>
                        {section.summary}
                      </span>
                    </span>
                    <ChevronDown
                      size={20}
                      className={`shrink-0 transition-transform duration-200 ${
                        isExpanded ? 'rotate-180' : ''
                      }`}
                      style={{ color: 'var(--primary)' }}
                    />
                  </button>
                  {isExpanded && (
                    <div id={`${section.id}-content`} className="px-5 pb-6 lg:px-6">
                      <div
                        className="space-y-3 border-t pt-5"
                        style={{ borderColor: 'var(--border)' }}
                      >
                        {section.content.map((paragraph, index) => (
                          <p
                            key={`${section.id}-${index}`}
                            className="text-sm leading-7 lg:text-base"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {paragraph}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="py-14" style={{ background: 'var(--surface)' }}>
        <div className="mx-auto max-w-4xl px-6">
          <div
            className="flex flex-col gap-6 rounded-3xl p-7 md:flex-row md:items-center lg:p-10"
            style={{ background: 'var(--surface-tertiary)', border: '1px solid var(--border)' }}
          >
            <div
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl"
              style={{ background: 'var(--surface)', color: 'var(--primary)' }}
            >
              <Mail size={25} />
            </div>
            <div className="flex-1">
              <h2 className="mb-2 font-display text-xl font-bold" style={{ color: 'var(--text)' }}>
                {document.footer.title}
              </h2>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {document.footer.description}
              </p>
            </div>
            <a
              href={`mailto:${document.footer.email}`}
              className="inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-opacity hover:opacity-80"
              style={{
                background: 'var(--primary-button-background)',
                color: 'var(--primary-button-text)',
              }}
            >
              Liên hệ CMS <Mail size={16} />
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
