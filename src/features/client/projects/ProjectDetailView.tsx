'use client';

/* eslint-disable @next/next/no-img-element */

import { useEffect, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Layers,
  Share2,
  Tag,
  TrendingUp,
  X,
  ZoomIn,
} from 'lucide-react';
import { LocalizedLink as Link } from '@/components/navigation/LocalizedLink';
import {
  getAboutColorThemeClass,
  getAboutIconComponent,
  isExternalUrl,
  isSafeUrl,
} from '@/features/about/about.constants';
import {
  getProjectGridClass,
  normalizeProjectSectionOrder,
} from '@/features/projects/project.constants';
import type { ProjectDraft, ProjectRecord, ProjectSectionKey } from '@/types/project.type';
import { sanitizeHtmlContent } from '@/utils/sanitize';

interface ProjectDetailViewProps {
  data: ProjectDraft;
  relatedProjects?: ProjectRecord[];
  isPreview?: boolean;
}

/** Shared presentational component rendered identically on /du-an/[id] and in Admin Live Preview. */
export default function ProjectDetailView({
  data,
  relatedProjects = [],
  isPreview = false,
}: ProjectDetailViewProps) {
  const [copied, setCopied] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const { settings } = data.content;
  const order = normalizeProjectSectionOrder(settings.sectionOrder);
  const heroImageSafe = isSafeUrl(data.heroImageUrl) ? data.heroImageUrl.trim() : '';
  const websiteSafe = isSafeUrl(settings.websiteUrl) ? settings.websiteUrl!.trim() : '';

  const bgMode = settings.heroBgMode || 'theme';
  const startColor = settings.heroBgColorStart || '#0f172a';
  const endColor = settings.heroBgColorEnd || '#1e3a5f';
  const overlayOpacity = Math.max(0, Math.min(100, settings.heroBgOverlayOpacity ?? 60)) / 100;

  const heroBgStyle =
    bgMode === 'custom_gradient'
      ? { background: `linear-gradient(135deg, ${startColor} 0%, ${endColor} 100%)` }
      : bgMode === 'image' && heroImageSafe
        ? { background: 'var(--dark-background)' }
        : {
            background: 'linear-gradient(135deg, var(--hero-start) 0%, var(--hero-middle) 100%)',
          };

  const activeMeta = (data.content.metaItems || [])
    .filter((item) => item.isActive)
    .map((item) => {
      if (item.key === 'client') {
        return { ...item, value: data.clientName?.trim() || item.value || '' };
      }
      if (item.key === 'duration') {
        const liveVal = [settings.duration, data.year ? `(${data.year})` : '']
          .filter(Boolean)
          .join(' ');
        return { ...item, value: liveVal || item.value || '' };
      }
      if (item.key === 'teamSize') {
        return { ...item, value: settings.teamSize?.trim() || item.value || '' };
      }
      if (item.key === 'category') {
        return { ...item, value: data.category?.trim() || item.value || '' };
      }
      return item;
    })
    .filter((item) => item.value?.trim());

  const activeResults = (data.content.results || []).filter(
    (item) => item.isActive && (item.metric?.trim() || item.label?.trim())
  );
  const overviewParagraphs = (data.content.overviewParagraphs || []).filter((p) => p?.trim());
  const activeChallenges = (data.content.challenges || []).filter(
    (item) => item.isActive && item.text?.trim()
  );
  const activeSolutions = (data.content.solutions || []).filter(
    (item) => item.isActive && item.text?.trim()
  );
  const activeGallery = (data.content.gallery || []).filter(
    (item) => item.isActive && isSafeUrl(item.imageUrl)
  );
  const technologies = (data.content.technologies || []).filter((t) => t?.trim());
  const testimonial = data.content.testimonial;

  const lightboxImages = [
    ...(heroImageSafe && !(settings.showHero && bgMode === 'image')
      ? [{ imageUrl: heroImageSafe, caption: data.title }]
      : []),
    ...activeGallery.map((g) => ({ imageUrl: g.imageUrl, caption: g.caption || data.title })),
  ];

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % Math.max(1, lightboxImages.length)
        );
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + lightboxImages.length) % Math.max(1, lightboxImages.length)
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, lightboxImages.length]);

  const renderCtaButton = () => {
    const label = settings.ctaBtnText?.trim() || 'Nhận tư vấn giải pháp';
    const url = isSafeUrl(settings.ctaBtnUrl) ? settings.ctaBtnUrl!.trim() : '/lien-he';
    const cls =
      'block w-full rounded-xl py-3 text-sm font-bold shadow-md transition-colors hover:bg-[var(--primary-button-background-hover)]';
    const style = {
      background: 'var(--primary-button-background)',
      color: 'var(--primary-button-text)',
    };
    if (isPreview) {
      return (
        <span className={cls} style={style}>
          {label}
        </span>
      );
    }
    if (isExternalUrl(url)) {
      return (
        <a href={url} target="_blank" rel="noopener noreferrer" className={cls} style={style}>
          {label}
        </a>
      );
    }
    return (
      <Link to={url} className={cls} style={style}>
        {label}
      </Link>
    );
  };

  const renderMetaBar = (isCompact = false): ReactNode => {
    if (!settings.showMeta || activeMeta.length === 0) return null;
    const count = activeMeta.length;
    const desktopCols = isCompact
      ? count === 1
        ? '@lg:grid-cols-1'
        : '@lg:grid-cols-2'
      : count === 1
        ? 'mb-10 @lg:grid-cols-1'
        : count === 2
          ? 'mb-10 @lg:grid-cols-2'
          : count === 3
            ? 'mb-10 @lg:grid-cols-3'
            : 'mb-10 @lg:grid-cols-4';
    return (
      <div
        key="meta"
        className={`grid grid-cols-1 gap-4 rounded-none border-x-0 border-t-0 border-b px-0 py-4 shadow-none @sm:grid-cols-2 @sm:gap-6 @sm:rounded-2xl @sm:border @sm:p-8 @sm:shadow-sm ${desktopCols}`}
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        {activeMeta.map((item, idx) => {
          const Icon = getAboutIconComponent(item.iconKey);
          const colorCls = getAboutColorThemeClass(item.colorTheme);
          return (
            <div key={`${item.key}-${idx}`} className="flex items-center gap-4">
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${colorCls}`}
              >
                <Icon size={22} />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium" style={{ color: 'var(--text-placeholder)' }}>
                  {item.label}
                </p>
                <p
                  className="truncate text-sm font-bold @sm:text-base"
                  style={{ color: 'var(--text)' }}
                >
                  {item.value}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderBodySection = (key: ProjectSectionKey): ReactNode => {
    switch (key) {
      case 'results': {
        if (!settings.showResults || activeResults.length === 0) return null;
        const theme = settings.resultsTheme || 'dark';
        const boxClass =
          theme === 'primary'
            ? 'bg-[var(--primary)] text-white shadow-xl'
            : theme === 'surface'
              ? 'border border-border bg-surface text-text shadow-sm'
              : 'bg-gradient-to-br from-slate-900 to-slate-800 text-white shadow-xl';
        const labelClass = theme === 'surface' ? 'text-text-muted' : 'text-slate-200';
        const headingColor = theme === 'surface' ? 'text-primary' : 'text-emerald-300';
        const borderClass = theme === 'surface' ? 'border-primary/40' : 'border-emerald-400/50';
        const metricClass = theme === 'surface' ? 'text-text' : 'text-white';

        return (
          <div key="results" className={`rounded-xl p-4 @sm:rounded-2xl @sm:p-8 ${boxClass}`}>
            <div
              className={`mb-6 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider ${headingColor}`}
            >
              <TrendingUp size={18} />
              {settings.resultsTitle || 'Kết quả nổi bật đạt được'}
            </div>
            <div className={`grid gap-6 ${getProjectGridClass(settings.resultsColumns)}`}>
              {activeResults.map((r) => (
                <div key={r.id} className={`border-l-2 pl-4 ${borderClass}`}>
                  <div
                    className={`font-display mb-1 text-xl font-extrabold @sm:text-3xl ${metricClass}`}
                  >
                    {r.metric}
                  </div>
                  <div className={`text-xs font-medium leading-snug ${labelClass}`}>{r.label}</div>
                </div>
              ))}
            </div>
          </div>
        );
      }

      case 'overview':
        if (!settings.showOverview || overviewParagraphs.length === 0) return null;
        return (
          <div key="overview">
            <h2
              className="font-display mb-3 text-xl font-bold @sm:mb-4 @sm:text-2xl"
              style={{ color: 'var(--text)' }}
            >
              {settings.overviewTitle || 'Tổng quan dự án'}
            </h2>
            <div
              className="space-y-3 text-[15px] leading-7 @sm:space-y-4 @sm:text-base @sm:leading-relaxed"
              style={{ color: 'var(--text-secondary)' }}
            >
              {overviewParagraphs.map((p, i) => (
                <p key={i} className="whitespace-pre-line">
                  {p}
                </p>
              ))}
            </div>
          </div>
        );

      case 'richContent':
        if (!settings.showRichContent || !data.content.richContentHtml?.trim()) return null;
        return (
          <div key="richContent">
            {settings.richContentTitle?.trim() && (
              <h2
                className="font-display mb-3 text-xl font-bold @sm:mb-4 @sm:text-2xl"
                style={{ color: 'var(--text)' }}
              >
                {settings.richContentTitle}
              </h2>
            )}
            <div
              className="prose prose-sm @sm:prose-base max-w-none leading-7 @sm:leading-relaxed content-html"
              style={{ color: 'var(--text-secondary)' }}
              dangerouslySetInnerHTML={{
                __html: sanitizeHtmlContent(data.content.richContentHtml),
              }}
            />
          </div>
        );

      case 'challengeSolution':
        if (
          !settings.showChallengeSolution ||
          (activeChallenges.length === 0 && activeSolutions.length === 0)
        ) {
          return null;
        }
        return (
          <div key="challengeSolution" className="grid grid-cols-1 gap-6 @md:grid-cols-2">
            {activeChallenges.length > 0 && (
              <div
                className="rounded-none border-x-0 border-t-0 border-b px-0 py-4 shadow-none @sm:rounded-2xl @sm:border @sm:p-6 @sm:shadow-sm"
                style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
              >
                <h3
                  className="font-display mb-3 flex items-center gap-2 text-base font-bold @sm:mb-4 @sm:text-lg"
                  style={{ color: 'var(--text)' }}
                >
                  <Tag className="text-amber-500" size={20} />
                  {data.content.challengesTitle || 'Bài toán & Thách thức'}
                </h3>
                <ul className="space-y-3">
                  {activeChallenges.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-start gap-2.5 text-sm leading-relaxed"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-amber-500" />
                      <span>{item.text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {activeSolutions.length > 0 && (
              <div
                className="rounded-none border-x-0 border-t-0 border-b px-0 py-4 shadow-none sm:rounded-2xl sm:border sm:p-6 sm:shadow-sm"
                style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
              >
                <h3
                  className="font-display mb-3 flex items-center gap-2 text-base font-bold sm:mb-4 sm:text-lg"
                  style={{ color: 'var(--text)' }}
                >
                  <CheckCircle2 className="text-emerald-500" size={20} />
                  {data.content.solutionsTitle || 'Giải pháp áp dụng'}
                </h3>
                <ul className="space-y-3">
                  {activeSolutions.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-start gap-2.5 text-sm leading-relaxed"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-500" />
                      <span>{item.text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        );

      case 'gallery': {
        if (!settings.showGallery || activeGallery.length === 0) return null;
        const heroOffset = heroImageSafe && !(settings.showHero && bgMode === 'image') ? 1 : 0;
        return (
          <div key="gallery">
            <h2 className="font-display mb-6 text-2xl font-bold" style={{ color: 'var(--text)' }}>
              {settings.galleryTitle || 'Hình ảnh giao diện thực tế'}
            </h2>
            <div className={`grid gap-4 ${getProjectGridClass(settings.galleryColumns)}`}>
              {activeGallery.map((img, i) => (
                <figure
                  key={img.id || i}
                  className="group overflow-hidden rounded-xl border shadow-sm"
                  style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
                >
                  <button
                    type="button"
                    onClick={() => !isPreview && setLightboxIndex(heroOffset + i)}
                    className={`relative block w-full overflow-hidden text-left ${
                      isPreview ? 'cursor-default' : 'cursor-zoom-in'
                    }`}
                    style={{ background: 'var(--surface-tertiary)' }}
                    title={isPreview ? undefined : 'Phóng to ảnh'}
                  >
                    <img
                      src={img.imageUrl}
                      alt={img.caption || `${data.title} ${i + 1}`}
                      className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    {!isPreview && (
                      <span className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-black/50 text-white opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
                        <ZoomIn size={15} />
                      </span>
                    )}
                  </button>
                  {img.caption?.trim() && (
                    <figcaption className="px-3 py-2 text-xs text-text-muted">
                      {img.caption}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          </div>
        );
      }

      case 'testimonial':
        if (!settings.showTestimonial || !testimonial?.quote?.trim()) return null;
        return (
          <div
            key="testimonial"
            className="relative overflow-hidden rounded-2xl border p-8"
            style={{ background: 'var(--primary-light)', borderColor: 'var(--border)' }}
          >
            <Award
              className="pointer-events-none absolute -bottom-4 -right-4 h-32 w-32"
              style={{ color: 'var(--primary-soft)' }}
            />
            <div className="relative z-10">
              <p
                className="mb-6 text-base font-medium italic leading-relaxed sm:text-lg"
                style={{ color: 'var(--text)' }}
              >
                &ldquo;{testimonial.quote}&rdquo;
              </p>
              <div className="flex items-center gap-4">
                {isSafeUrl(testimonial.avatarUrl) ? (
                  <img
                    src={testimonial.avatarUrl}
                    alt={testimonial.author || 'Khách hàng'}
                    className="h-12 w-12 rounded-full border-2 border-white object-cover shadow"
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-sm font-bold text-white shadow">
                    {(testimonial.author || 'K').charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <h4 className="text-sm font-bold" style={{ color: 'var(--text)' }}>
                    {testimonial.author || 'Khách hàng'}
                  </h4>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {[testimonial.role, testimonial.company].filter(Boolean).join(' · ')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  const hasSidebar =
    (settings.showTechStack && technologies.length > 0) ||
    settings.showCta ||
    (settings.showRelated && relatedProjects.length > 0);

  return (
    <div
      className="@container min-h-screen pb-16"
      style={{ background: 'var(--surface-secondary)' }}
    >
      {/* Hero Banner */}
      {settings.showHero && (
        <section className="relative overflow-hidden pb-20 pt-12" style={heroBgStyle}>
          {bgMode === 'image' && heroImageSafe && (
            <>
              <img
                src={heroImageSafe}
                alt={data.title}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-slate-950" style={{ opacity: overlayOpacity }} />
            </>
          )}
          <div className="relative z-10 mx-auto max-w-7xl px-4 @sm:px-6">
            {isPreview ? (
              <span className="mb-8 inline-flex items-center gap-2 text-sm text-blue-300">
                <ArrowLeft size={16} /> Quay lại danh sách dự án
              </span>
            ) : (
              <Link
                to="/du-an"
                className="mb-8 inline-flex items-center gap-2 text-sm text-blue-300 transition-colors hover:text-white"
              >
                <ArrowLeft size={16} /> Quay lại danh sách dự án
              </Link>
            )}

            <div className="grid grid-cols-1 items-end gap-8 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <div className="mb-4 flex flex-wrap items-center gap-3">
                  {data.category && (
                    <span
                      className="rounded-full px-3.5 py-1 text-xs font-semibold uppercase tracking-wide text-white"
                      style={{ background: 'var(--primary)' }}
                    >
                      {data.category}
                    </span>
                  )}
                  {data.year && (
                    <span
                      className="flex items-center gap-1 text-xs"
                      style={{ color: 'var(--dark-text-secondary)' }}
                    >
                      <Calendar size={13} />
                      Năm thực hiện: {data.year}
                    </span>
                  )}
                </div>

                <h1 className="font-display mb-5 text-3xl font-bold leading-tight text-white sm:text-4xl lg:text-5xl">
                  {data.title || 'Tiêu đề dự án'}
                </h1>

                {data.summary && (
                  <p
                    className="max-w-3xl text-base leading-relaxed sm:text-lg"
                    style={{ color: 'var(--dark-text-secondary)' }}
                  >
                    {data.summary}
                  </p>
                )}
              </div>

              <div className="flex gap-3 lg:col-span-4 lg:justify-end">
                {websiteSafe &&
                  (isPreview ? (
                    <span
                      className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold shadow-lg"
                      style={{
                        background: 'var(--primary-button-background)',
                        color: 'var(--primary-button-text)',
                      }}
                    >
                      {settings.heroPrimaryBtnText || 'Ghé thăm Website'}
                      <ExternalLink size={16} />
                    </span>
                  ) : (
                    <a
                      href={websiteSafe}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold shadow-lg transition-colors hover:bg-[var(--primary-button-background-hover)]"
                      style={{
                        background: 'var(--primary-button-background)',
                        color: 'var(--primary-button-text)',
                      }}
                    >
                      {settings.heroPrimaryBtnText || 'Ghé thăm Website'}
                      <ExternalLink size={16} />
                    </a>
                  ))}

                <button
                  type="button"
                  onClick={() => {
                    if (!isPreview && typeof navigator !== 'undefined' && navigator.clipboard) {
                      void navigator.clipboard.writeText(window.location.href).then(() => {
                        setCopied(true);
                        window.setTimeout(() => setCopied(false), 2000);
                      });
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 px-3 py-3 text-xs font-medium text-white transition-colors hover:bg-white/10"
                  title="Sao chép liên kết chia sẻ"
                >
                  {copied ? <Check size={16} /> : <Share2 size={18} />}
                  {copied && <span>Đã sao chép</span>}
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Main Content */}
      <div
        className={`relative z-20 mx-auto max-w-7xl px-4 @sm:px-6 ${settings.showHero ? '-mt-10' : 'pt-10'}`}
      >
        {heroImageSafe && !(settings.showHero && bgMode === 'image') && (
          <button
            type="button"
            onClick={() => !isPreview && setLightboxIndex(0)}
            className={`group relative mb-10 block w-full overflow-hidden rounded-2xl border shadow-2xl ${
              isPreview ? 'cursor-default' : 'cursor-zoom-in'
            }`}
            style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
            title={isPreview ? undefined : 'Phóng to ảnh'}
          >
            <img
              src={heroImageSafe}
              alt={data.title}
              className="aspect-[21/9] w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
            />
            {!isPreview && (
              <span className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
                <ZoomIn size={16} />
              </span>
            )}
          </button>
        )}

        {/* Render Meta full-width when first; compact 2-col grid when moved inside 8-col body */}
        {order.includes('meta') && order[0] === 'meta' && renderMetaBar(false)}

        <div className="grid grid-cols-1 gap-8 @lg:grid-cols-12 @lg:gap-10">
          <div
            className={`space-y-8 @sm:space-y-10 ${hasSidebar ? '@lg:col-span-8' : '@lg:col-span-12'}`}
          >
            {order.map((key) => {
              if (key === 'meta') {
                return order[0] === 'meta' ? null : renderMetaBar(hasSidebar);
              }
              return renderBodySection(key);
            })}
          </div>

          {hasSidebar && (
            <aside className="space-y-6 @lg:col-span-4 @lg:sticky @lg:top-24 @lg:self-start">
              {settings.showTechStack && technologies.length > 0 && (
                <div
                  className="rounded-none border-x-0 border-t-0 border-b px-0 py-4 shadow-none @sm:rounded-2xl @sm:border @sm:p-6 @sm:shadow-sm"
                  style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
                >
                  <h4
                    className="font-display mb-4 flex items-center gap-2 text-base font-bold"
                    style={{ color: 'var(--text)' }}
                  >
                    <Layers size={18} style={{ color: 'var(--primary)' }} />
                    {settings.techStackTitle || 'Công nghệ sử dụng'}
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {technologies.map((tech) => (
                      <span
                        key={tech}
                        className="rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-[var(--primary-light)] hover:text-[var(--primary-text)]"
                        style={{
                          background: 'var(--surface-tertiary)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {settings.showCta && (
                <div
                  className="rounded-2xl p-6 text-center text-white shadow-lg"
                  style={{ background: 'var(--primary)' }}
                >
                  <h4 className="font-display mb-2 text-xl font-bold">
                    {settings.ctaTitle || 'Bạn có ý tưởng dự án mới?'}
                  </h4>
                  <p className="mb-5 text-xs leading-relaxed text-blue-100">
                    {settings.ctaDescription ||
                      'Đội ngũ tư vấn kiến trúc công nghệ sẵn sàng hỗ trợ khảo sát và lên giải pháp tối ưu nhất cho bạn.'}
                  </p>
                  {renderCtaButton()}
                </div>
              )}

              {settings.showRelated && relatedProjects.length > 0 && (
                <div
                  className="rounded-none border-x-0 border-t-0 border-b px-0 py-4 shadow-none sm:rounded-2xl sm:border sm:p-6 sm:shadow-sm"
                  style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
                >
                  <h4
                    className="font-display mb-4 text-sm font-semibold"
                    style={{ color: 'var(--text)' }}
                  >
                    Dự án tương tự
                  </h4>
                  <div className="space-y-4">
                    {relatedProjects.map((p) => {
                      const content = (
                        <>
                          {isSafeUrl(p.heroImageUrl) ? (
                            <img
                              src={p.heroImageUrl!}
                              alt={p.title}
                              className="h-14 w-20 shrink-0 rounded-lg object-cover transition-transform group-hover:scale-105"
                              style={{ background: 'var(--surface-tertiary)' }}
                            />
                          ) : (
                            <div
                              className="h-14 w-20 shrink-0 rounded-lg"
                              style={{ background: 'var(--surface-tertiary)' }}
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <span
                              className="text-[10px] font-bold uppercase tracking-wider"
                              style={{ color: 'var(--primary)' }}
                            >
                              {p.category}
                            </span>
                            <h5
                              className="mt-0.5 line-clamp-2 text-xs font-semibold leading-snug transition-colors group-hover:text-[var(--primary)]"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              {p.title}
                            </h5>
                          </div>
                        </>
                      );

                      return isPreview ? (
                        <div key={p.projectId} className="group flex items-center gap-3">
                          {content}
                        </div>
                      ) : (
                        <Link
                          key={p.projectId}
                          to={`/du-an/${p.slug || p.projectId}`}
                          className="group flex items-center gap-3"
                        >
                          {content}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </aside>
          )}
        </div>

        {/* Bottom Prev / Next style project navigation */}
        {!isPreview && relatedProjects.length > 0 && (
          <div
            className="mt-12 grid grid-cols-1 gap-4 border-t pt-8 sm:grid-cols-2"
            style={{ borderColor: 'var(--border)' }}
          >
            {relatedProjects.slice(0, 2).map((p, idx) => (
              <Link
                key={`nav-${p.projectId}`}
                to={`/du-an/${p.slug || p.projectId}`}
                className={`group flex items-center gap-4 rounded-2xl border p-4 transition-all hover:shadow-md ${
                  idx === 1 ? 'sm:flex-row-reverse sm:text-right' : ''
                }`}
                style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-secondary text-text-muted transition-colors group-hover:bg-primary-light group-hover:text-primary">
                  {idx === 0 ? <ArrowLeft size={18} /> : <ArrowRight size={18} />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-medium text-text-muted">
                    {idx === 0 ? 'Dự án khác' : 'Xem tiếp'} · {p.category}
                  </div>
                  <div className="truncate text-sm font-semibold text-text group-hover:text-primary">
                    {p.title}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Fullscreen Lightbox */}
      {!isPreview && lightboxIndex !== null && lightboxImages[lightboxIndex] && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxIndex(null)}
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            className="absolute right-4 top-4 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
            aria-label="Đóng xem ảnh"
          >
            <X size={20} />
          </button>

          {lightboxImages.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex(
                    (lightboxIndex - 1 + lightboxImages.length) % lightboxImages.length
                  );
                }}
                className="absolute left-4 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25"
                aria-label="Ảnh trước"
              >
                <ChevronLeft size={22} />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((lightboxIndex + 1) % lightboxImages.length);
                }}
                className="absolute right-4 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25"
                aria-label="Ảnh tiếp theo"
              >
                <ChevronRight size={22} />
              </button>
            </>
          )}

          <figure
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90vh] max-w-5xl flex-col items-center gap-3"
          >
            <img
              src={lightboxImages[lightboxIndex].imageUrl}
              alt={lightboxImages[lightboxIndex].caption || data.title}
              className="max-h-[80vh] w-auto max-w-full rounded-xl object-contain shadow-2xl"
            />
            <figcaption className="text-center text-sm text-white/85">
              {lightboxImages[lightboxIndex].caption}
              {lightboxImages.length > 1 && (
                <span className="ml-2 text-xs text-white/55">
                  ({lightboxIndex + 1}/{lightboxImages.length})
                </span>
              )}
            </figcaption>
          </figure>
        </div>
      )}
    </div>
  );
}
