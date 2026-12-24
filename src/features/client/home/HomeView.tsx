'use client';

/* eslint-disable react/no-unescaped-entities, @next/next/no-img-element */

import { useState, useEffect, type ReactNode, type CSSProperties } from 'react';
import { LocalizedLink as Link } from '@/components/navigation/LocalizedLink';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Star,
  Play,
  Code2,
  Palette,
  Sparkles,
  ShieldCheck,
  Cloud,
  BarChart3,
  Users,
  Award,
  Building2,
  Activity,
  Calendar,
  Layers,
  type LucideIcon,
} from 'lucide-react';
import type { Banner, StatsItem } from '@/types/banner.type';
import type { ResPostListDTO } from '@/types/post.type';
import type { GeneralInfo } from '@/types/setting.type';
import type { HomeContentState, HomeIconName, SectionBgVariant } from '@/types/home-setting.type';

function resolveSectionBg(
  variant: SectionBgVariant | undefined,
  fallbackStyle: CSSProperties,
  fallbackIsDark = false
): { style: CSSProperties; isDark: boolean } {
  if (!variant || variant === 'default') {
    return { style: fallbackStyle, isDark: fallbackIsDark };
  }
  if (variant === 'gradient') {
    return {
      style: { background: 'linear-gradient(135deg, #1d4ed8 0%, #1e1b4b 100%)' },
      isDark: true,
    };
  }
  if (variant === 'dark') {
    return { style: { background: 'var(--dark-background)' }, isDark: true };
  }
  if (variant === 'light') {
    return { style: { background: 'var(--surface-secondary)' }, isDark: false };
  }
  return { style: { background: 'var(--surface)' }, isDark: false };
}

const ICON_MAP: Record<HomeIconName, LucideIcon> = {
  Code2,
  Palette,
  Sparkles,
  ShieldCheck,
  Cloud,
  BarChart3,
  Users,
  Award,
  Building2,
  Activity,
  Layers,
  Star,
};

const defaultNews = [
  {
    id: 1,
    title: 'CMS đạt giải thưởng "Công ty công nghệ tiêu biểu 2024"',
    date: '10/07/2024',
    category: 'Tin công ty',
    image:
      'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?w=400&h=250&fit=crop&auto=format',
    excerpt:
      'Tại lễ trao giải thường niên, CMS vinh dự nhận giải thưởng danh giá nhất trong lĩnh vực công nghệ Việt Nam năm 2024...',
    slug: 'bai-viet-1',
  },
  {
    id: 2,
    title: 'Xu hướng AI trong phát triển phần mềm doanh nghiệp',
    date: '08/07/2024',
    category: 'Công nghệ',
    image:
      'https://images.unsplash.com/photo-1677442135703-1787eea5ce01?w=400&h=250&fit=crop&auto=format',
    excerpt:
      'Trí tuệ nhân tạo đang định hình lại cách các doanh nghiệp tiếp cận việc phát triển và vận hành phần mềm...',
    slug: 'bai-viet-2',
  },
  {
    id: 3,
    title: 'Hướng dẫn chuyển đổi số cho doanh nghiệp vừa và nhỏ',
    date: '05/07/2024',
    category: 'Kiến thức',
    image:
      'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=400&h=250&fit=crop&auto=format',
    excerpt:
      'Chuyển đổi số không còn là bài toán chỉ dành cho doanh nghiệp lớn. Hướng dẫn này cung cấp lộ trình...',
    slug: 'bai-viet-3',
  },
];

const FALLBACK_BANNER = {
  title: 'Kiến tạo tương lai số',
  highlightText: 'cho doanh nghiệp của bạn',
  subtitle: 'Đã phục vụ 500+ doanh nghiệp trên toàn quốc',
  description:
    'CMS cung cấp giải pháp công nghệ toàn diện — từ phát triển phần mềm đến chuyển đổi số — giúp doanh nghiệp tăng trưởng bền vững trong kỷ nguyên số.',
  imageUrl:
    'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=560&h=420&fit=crop&auto=format',
  mobileImageUrl: '',
  primaryBtnText: 'Tư vấn miễn phí',
  primaryBtnUrl: '/lien-he',
  secondaryBtnText: 'Xem dự án',
  secondaryBtnUrl: '/du-an',
  floatingBadgeText: 'Đã phục vụ 500+ doanh nghiệp',
  statsJson:
    '[{"num": "500+", "label": "Khách hàng"}, {"num": "200+", "label": "Dự án hoàn thành"}, {"num": "10+", "label": "Năm kinh nghiệm"}]',
};

function HomeLink({
  to,
  isPreview,
  className,
  style,
  children,
}: {
  to: string;
  isPreview: boolean;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  if (isPreview) {
    return (
      <span
        role="link"
        aria-disabled="true"
        className={`${className || ''} cursor-default`}
        style={style}
      >
        {children}
      </span>
    );
  }
  return (
    <Link to={to} className={className} style={style}>
      {children}
    </Link>
  );
}

export interface HomeViewProps {
  banners: Banner[];
  homeContent: HomeContentState;
  posts: ResPostListDTO[];
  generalInfo: GeneralInfo | null;
  isPreview?: boolean;
  previewScope?: 'full' | 'hero';
  pinnedBanner?: Banner | null;
  isMobileViewport?: boolean;
  activeSectionKey?: string | null;
}

export default function HomeView({
  banners,
  homeContent,
  posts,
  generalInfo,
  isPreview = false,
  previewScope = 'full',
  pinnedBanner = null,
  isMobileViewport = false,
  activeSectionKey = null,
}: HomeViewProps) {
  const [testimonialIdx, setTestimonialIdx] = useState(0);
  const [projectIdx, setProjectIdx] = useState(0);
  const [currentBannerIdx, setCurrentBannerIdx] = useState(0);

  const visibleBanners = pinnedBanner ? [pinnedBanner] : banners.slice(0, homeContent.maxBanners);
  const safeBannerIdx = visibleBanners.length > 0 ? currentBannerIdx % visibleBanners.length : 0;

  // Banner auto-slider timer (respects maxBanners and autoSlideInterval; 0 = disabled)
  useEffect(() => {
    if (pinnedBanner || visibleBanners.length <= 1 || homeContent.autoSlideInterval <= 0) return;
    const timer = setInterval(() => {
      setCurrentBannerIdx((prev) => (prev + 1) % visibleBanners.length);
    }, homeContent.autoSlideInterval);
    return () => clearInterval(timer);
  }, [pinnedBanner, visibleBanners.length, homeContent.autoSlideInterval]);

  const testimonialItems = homeContent.testimonials.items;
  const projectItems = homeContent.projects.items;

  // Testimonial auto-slider timer
  useEffect(() => {
    if (testimonialItems.length <= 1) return;
    const timer = setInterval(
      () => setTestimonialIdx((prev) => (prev + 1) % testimonialItems.length),
      5000
    );
    return () => clearInterval(timer);
  }, [testimonialItems.length]);

  const safeTestimonialIdx =
    testimonialItems.length > 0 ? testimonialIdx % testimonialItems.length : 0;
  const safeProjectIdx =
    projectItems.length > 0 ? Math.min(projectIdx, projectItems.length - 1) : 0;

  const activeBanner = visibleBanners[safeBannerIdx] || FALLBACK_BANNER;
  const activeHeroImage =
    isMobileViewport && activeBanner.mobileImageUrl
      ? activeBanner.mobileImageUrl
      : activeBanner.imageUrl;

  let heroStats: StatsItem[] = [];
  try {
    if (activeBanner.statsJson) {
      heroStats = JSON.parse(activeBanner.statsJson);
    }
  } catch {
    heroStats = [
      { num: '500+', label: 'Khách hàng' },
      { num: '200+', label: 'Dự án hoàn thành' },
      { num: '10+', label: 'Năm kinh nghiệm' },
    ];
  }

  const getHighlightClass = (key: string) =>
    isPreview && activeSectionKey === key
      ? 'ring-2 ring-inset ring-primary/70 transition-shadow'
      : '';

  return (
    <div>
      {/* =========================================================
          1. Hero Section
          ========================================================= */}
      <section
        data-home-section="hero"
        className="relative overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)',
          minHeight: previewScope === 'hero' ? 480 : 560,
        }}
      >
        <div
          className="absolute inset-0 opacity-15 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at center, rgba(255,255,255,0.2) 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />

        <div className="relative max-w-7xl mx-auto px-6 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Text Column */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              {activeBanner.subtitle && (
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-white/90 text-xs sm:text-sm backdrop-blur-md">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>{activeBanner.subtitle}</span>
                </div>
              )}

              <h1 className="font-display font-bold text-3xl sm:text-4xl lg:text-5xl text-white leading-tight">
                {activeBanner.title}
                {activeBanner.highlightText && (
                  <>
                    <br />
                    <span className="text-blue-400 bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-indigo-300 to-cyan-300">
                      {activeBanner.highlightText}
                    </span>
                  </>
                )}
              </h1>

              {activeBanner.description && (
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl mx-auto lg:mx-0">
                  {activeBanner.description}
                </p>
              )}

              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 pt-2">
                {activeBanner.primaryBtnText && (
                  <HomeLink
                    isPreview={isPreview}
                    to={activeBanner.primaryBtnUrl || '/lien-he'}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-semibold text-white bg-blue-600 hover:bg-blue-500 shadow-lg shadow-blue-500/30 hover:shadow-blue-500/50 transition-all text-sm group"
                  >
                    <span>{activeBanner.primaryBtnText}</span>
                    <ArrowRight
                      size={16}
                      className="group-hover:translate-x-1 transition-transform"
                    />
                  </HomeLink>
                )}

                {activeBanner.secondaryBtnText && (
                  <HomeLink
                    isPreview={isPreview}
                    to={activeBanner.secondaryBtnUrl || '/du-an'}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-semibold text-white border border-white/20 bg-white/5 hover:bg-white/10 backdrop-blur-sm transition-all text-sm"
                  >
                    <Play size={14} className="fill-white/80" />
                    <span>{activeBanner.secondaryBtnText}</span>
                  </HomeLink>
                )}
              </div>

              {heroStats.length > 0 && (
                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-8 sm:gap-10 pt-6 border-t border-white/10">
                  {heroStats.map((item, idx) => (
                    <div key={idx} className="space-y-0.5 text-center lg:text-left">
                      <div className="text-2xl sm:text-3xl font-bold font-mono text-white tracking-tight">
                        {item.num}
                      </div>
                      <div className="text-xs font-medium text-slate-400">{item.label}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right Image Column */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="relative w-full max-w-md sm:max-w-lg">
                <div className="overflow-hidden rounded-2xl border border-white/15 shadow-2xl aspect-[4/3] bg-slate-800 group">
                  {activeHeroImage ? (
                    <img
                      src={activeHeroImage}
                      alt={activeBanner.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
                      Chưa có hình ảnh
                    </div>
                  )}
                </div>

                {activeBanner.floatingBadgeText && (
                  <div className="absolute -bottom-4 -left-4 sm:-left-6 bg-slate-900/90 backdrop-blur-md border border-white/15 rounded-2xl px-4 py-3 shadow-2xl flex items-center gap-3 max-w-[90%]">
                    <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-sm font-bold shrink-0">
                      ★
                    </div>
                    <span className="text-xs sm:text-sm font-semibold text-slate-100 truncate">
                      {activeBanner.floatingBadgeText}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Carousel Slide Indicators & Controls */}
        {visibleBanners.length > 1 && (
          <div className="relative max-w-7xl mx-auto px-6 pb-6 flex items-center justify-between z-20">
            <div className="flex items-center gap-2">
              {visibleBanners.map((_, bIdx) => (
                <button
                  key={bIdx}
                  type="button"
                  onClick={() => setCurrentBannerIdx(bIdx)}
                  className={`h-2 rounded-full transition-all ${
                    safeBannerIdx === bIdx ? 'w-8 bg-blue-500' : 'w-2 bg-white/30 hover:bg-white/50'
                  }`}
                  aria-label={`Chuyển sang banner ${bIdx + 1}`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setCurrentBannerIdx(
                    (prev) => (prev - 1 + visibleBanners.length) % visibleBanners.length
                  )
                }
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors border border-white/10"
                aria-label="Banner trước"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                onClick={() => setCurrentBannerIdx((prev) => (prev + 1) % visibleBanners.length)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors border border-white/10"
                aria-label="Banner tiếp theo"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Dynamic Sections rendered in configured sectionOrder */}
      {previewScope === 'full' &&
        homeContent.sectionOrder.map((sectionKey) => {
          if (sectionKey === 'about' && homeContent.about.isVisible) {
            const about = homeContent.about;
            const bg = resolveSectionBg(about.bgVariant, {
              background: 'var(--background)',
              borderColor: 'var(--border)',
            });
            return (
              <section
                key="about"
                data-home-section="about"
                className={`py-20 border-b ${getHighlightClass('about')}`}
                style={{ ...bg.style, borderColor: 'var(--border)' }}
              >
                <div className="max-w-7xl mx-auto px-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
                    <div>
                      <div
                        className={`text-xs font-bold uppercase tracking-widest mb-3 flex items-center gap-2 ${
                          bg.isDark ? 'text-blue-300' : ''
                        }`}
                        style={!bg.isDark ? { color: 'var(--primary)' } : undefined}
                      >
                        <Sparkles size={14} /> {about.eyebrow}
                      </div>

                      <h2
                        className={`font-display text-3xl lg:text-4xl font-bold leading-tight mb-5 ${
                          bg.isDark ? 'text-white' : ''
                        }`}
                        style={!bg.isDark ? { color: 'var(--text)' } : undefined}
                      >
                        {about.title}
                      </h2>

                      <p
                        className={`text-base leading-relaxed mb-6 ${
                          bg.isDark ? 'text-slate-200' : ''
                        }`}
                        style={!bg.isDark ? { color: 'var(--text-secondary)' } : undefined}
                      >
                        {about.description || generalInfo?.websiteDescription}
                      </p>

                      {about.subDescription && (
                        <p
                          className={`text-base leading-relaxed mb-8 ${
                            bg.isDark ? 'text-slate-300' : ''
                          }`}
                          style={!bg.isDark ? { color: 'var(--text-muted)' } : undefined}
                        >
                          {about.subDescription}
                        </p>
                      )}

                      {about.linkText && (
                        <HomeLink
                          isPreview={isPreview}
                          to={about.linkUrl || '/gioi-thieu'}
                          className={`inline-flex items-center gap-2 font-semibold text-sm transition-opacity hover:opacity-80 ${
                            bg.isDark ? 'text-blue-300' : ''
                          }`}
                          style={!bg.isDark ? { color: 'var(--primary)' } : undefined}
                        >
                          {about.linkText} <ArrowRight size={15} />
                        </HomeLink>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      {about.stats.map((stat, sIdx) => {
                        const StatIcon = ICON_MAP[stat.icon] || Award;
                        return (
                          <div
                            key={`${stat.num}-${sIdx}`}
                            className="p-6 rounded-2xl border transition-all hover:shadow-md"
                            style={{
                              background: 'var(--surface)',
                              borderColor: 'var(--border)',
                            }}
                          >
                            <div
                              className={`w-10 h-10 rounded-xl ${stat.bgColor || 'bg-blue-500/10'} ${stat.accentColor || 'text-blue-500'} flex items-center justify-center mb-3`}
                            >
                              <StatIcon size={20} />
                            </div>

                            <div
                              className="font-display font-bold text-3xl mb-1"
                              style={{ color: 'var(--text)' }}
                            >
                              {stat.num}
                            </div>

                            <div
                              className="text-xs sm:text-sm font-medium"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              {stat.label}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </section>
            );
          }

          if (sectionKey === 'services' && homeContent.services.isVisible) {
            const servicesCfg = homeContent.services;
            const bg = resolveSectionBg(servicesCfg.bgVariant, {
              background: 'var(--surface-secondary)',
            });
            return (
              <section
                key="services"
                data-home-section="services"
                className={`py-20 ${getHighlightClass('services')}`}
                style={bg.style}
              >
                <div className="max-w-7xl mx-auto px-6">
                  <div className="text-center mb-14">
                    <div
                      className={`text-xs font-bold uppercase tracking-widest mb-3 flex items-center justify-center gap-2 ${
                        bg.isDark ? 'text-blue-300' : ''
                      }`}
                      style={!bg.isDark ? { color: 'var(--primary)' } : undefined}
                    >
                      <Layers size={14} /> {servicesCfg.eyebrow}
                    </div>

                    <h2
                      className={`font-display text-3xl lg:text-4xl font-bold ${
                        bg.isDark ? 'text-white' : ''
                      }`}
                      style={!bg.isDark ? { color: 'var(--text)' } : undefined}
                    >
                      {servicesCfg.title}
                    </h2>

                    {servicesCfg.description && (
                      <p
                        className={`mt-3 max-w-2xl mx-auto text-sm sm:text-base ${
                          bg.isDark ? 'text-slate-200' : ''
                        }`}
                        style={!bg.isDark ? { color: 'var(--text-secondary)' } : undefined}
                      >
                        {servicesCfg.description}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {servicesCfg.items.map((service, idx) => {
                      const ServiceIcon = ICON_MAP[service.icon] || Sparkles;
                      return (
                        <HomeLink
                          key={`${service.title}-${idx}`}
                          isPreview={isPreview}
                          to={service.linkUrl || '/dich-vu'}
                          className="rounded-2xl p-7 border transition-all duration-300 hover:-translate-y-1 hover:shadow-xl group block"
                          style={{
                            background: 'var(--surface)',
                            borderColor: 'var(--border)',
                          }}
                        >
                          <div
                            className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${service.gradient || 'from-blue-600 to-indigo-600'} flex items-center justify-center text-white mb-5 shadow-lg shadow-blue-500/10 group-hover:scale-110 transition-transform`}
                          >
                            <ServiceIcon size={22} />
                          </div>

                          <h3
                            className="font-display font-semibold text-lg mb-2.5"
                            style={{ color: 'var(--text)' }}
                          >
                            {service.title}
                          </h3>

                          <p
                            className="text-sm leading-relaxed"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {service.desc}
                          </p>

                          <div
                            className="mt-5 flex items-center gap-1.5 text-xs sm:text-sm font-semibold group-hover:gap-2.5 transition-all"
                            style={{ color: 'var(--primary)' }}
                          >
                            <span>Tìm hiểu thêm</span>
                            <ArrowRight size={14} />
                          </div>
                        </HomeLink>
                      );
                    })}
                  </div>
                </div>
              </section>
            );
          }

          if (sectionKey === 'projects' && homeContent.projects.isVisible) {
            const projectsCfg = homeContent.projects;
            const bg = resolveSectionBg(projectsCfg.bgVariant, {
              background: 'var(--surface)',
            });
            return (
              <section
                key="projects"
                data-home-section="projects"
                className={`py-20 ${getHighlightClass('projects')}`}
                style={bg.style}
              >
                <div className="max-w-7xl mx-auto px-6">
                  <div className="flex items-end justify-between mb-10">
                    <div>
                      <div
                        className={`text-xs font-bold uppercase tracking-widest mb-3 flex items-center gap-2 ${
                          bg.isDark ? 'text-blue-300' : ''
                        }`}
                        style={!bg.isDark ? { color: 'var(--primary)' } : undefined}
                      >
                        <Award size={14} /> {projectsCfg.eyebrow}
                      </div>

                      <h2
                        className={`font-display text-3xl font-bold ${bg.isDark ? 'text-white' : ''}`}
                        style={!bg.isDark ? { color: 'var(--text)' } : undefined}
                      >
                        {projectsCfg.title}
                      </h2>
                    </div>

                    {projectItems.length > 1 && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setProjectIdx(Math.max(0, safeProjectIdx - 1))}
                          className="w-10 h-10 rounded-xl border flex items-center justify-center disabled:opacity-30 hover:bg-[var(--hover)] transition-colors"
                          style={{
                            borderColor: 'var(--border)',
                            color: 'var(--text-secondary)',
                          }}
                          disabled={safeProjectIdx === 0}
                          aria-label="Dự án trước"
                        >
                          <ChevronLeft size={18} />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setProjectIdx(Math.min(projectItems.length - 1, safeProjectIdx + 1))
                          }
                          className="w-10 h-10 rounded-xl border flex items-center justify-center disabled:opacity-30 hover:bg-[var(--hover)] transition-colors"
                          style={{
                            borderColor: 'var(--border)',
                            color: 'var(--text-secondary)',
                          }}
                          disabled={safeProjectIdx >= projectItems.length - 1}
                          aria-label="Dự án tiếp theo"
                        >
                          <ChevronRight size={18} />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {projectItems.slice(safeProjectIdx, safeProjectIdx + 3).map((project, idx) => (
                      <HomeLink
                        key={`${project.title}-${idx}`}
                        isPreview={isPreview}
                        to={project.url || '/du-an'}
                        className="group block rounded-2xl overflow-hidden border hover:shadow-xl transition-all"
                        style={{
                          background: 'var(--surface-secondary)',
                          borderColor: 'var(--border)',
                        }}
                      >
                        <div
                          className="relative aspect-video overflow-hidden"
                          style={{ background: 'var(--surface-tertiary)' }}
                        >
                          {project.image && (
                            <img
                              src={project.image}
                              alt={project.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                          )}

                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

                          {project.tag && (
                            <span className="absolute top-3 left-3 text-xs font-semibold text-white bg-blue-600 px-2.5 py-1 rounded-full shadow-md">
                              {project.tag}
                            </span>
                          )}
                        </div>

                        <div className="p-5" style={{ background: 'var(--surface)' }}>
                          <h3
                            className="font-display font-semibold leading-snug text-base"
                            style={{ color: 'var(--text)' }}
                          >
                            {project.title}
                          </h3>

                          <p className="text-xs mt-1.5" style={{ color: 'var(--text-muted)' }}>
                            Khách hàng: {project.client}
                          </p>
                        </div>
                      </HomeLink>
                    ))}
                  </div>

                  {projectsCfg.viewAllText && (
                    <div className="text-center mt-10">
                      <HomeLink
                        isPreview={isPreview}
                        to={projectsCfg.viewAllUrl || '/du-an'}
                        className="inline-flex items-center gap-2 font-semibold text-sm px-6 py-3 rounded-xl border hover:opacity-85 transition-opacity"
                        style={{
                          borderColor: 'var(--border)',
                          color: 'var(--text)',
                          background: 'var(--surface)',
                        }}
                      >
                        {projectsCfg.viewAllText} <ArrowRight size={15} />
                      </HomeLink>
                    </div>
                  )}
                </div>
              </section>
            );
          }

          if (sectionKey === 'testimonials' && homeContent.testimonials.isVisible) {
            const tmCfg = homeContent.testimonials;
            const bg = resolveSectionBg(
              tmCfg.bgVariant,
              { background: 'var(--dark-background)' },
              true
            );
            return (
              <section
                key="testimonials"
                data-home-section="testimonials"
                className={`py-20 ${getHighlightClass('testimonials')}`}
                style={bg.style}
              >
                <div className="max-w-4xl mx-auto px-6 text-center">
                  <div
                    className={`text-xs font-bold uppercase tracking-widest mb-3 flex items-center justify-center gap-2 ${
                      bg.isDark ? 'text-blue-300' : ''
                    }`}
                    style={!bg.isDark ? { color: 'var(--primary)' } : undefined}
                  >
                    <Star size={14} className="fill-current" /> {tmCfg.eyebrow}
                  </div>

                  <h2
                    className="font-display text-3xl font-bold mb-12"
                    style={{ color: bg.isDark ? 'var(--dark-text)' : 'var(--text)' }}
                  >
                    {tmCfg.title}
                  </h2>

                  {testimonialItems.length > 0 && (
                    <>
                      <div className="relative">
                        {testimonialItems.map((t, i) => (
                          <div
                            key={`${t.name}-${i}`}
                            className={`transition-all duration-500 ${
                              i === safeTestimonialIdx
                                ? 'opacity-100'
                                : 'opacity-0 absolute inset-0 pointer-events-none'
                            }`}
                          >
                            <div className="flex justify-center gap-1 mb-4">
                              {Array.from({ length: t.rating || 5 }).map((_, j) => (
                                <Star
                                  key={j}
                                  size={18}
                                  fill="var(--rating)"
                                  style={{ color: 'var(--rating)' }}
                                />
                              ))}
                            </div>

                            <blockquote
                              className="text-lg sm:text-xl leading-relaxed italic mb-8"
                              style={{
                                color: bg.isDark
                                  ? 'var(--dark-text-secondary)'
                                  : 'var(--text-secondary)',
                              }}
                            >
                              "{t.content}"
                            </blockquote>

                            <div className="flex items-center justify-center gap-4">
                              {t.avatar && (
                                <img
                                  src={t.avatar}
                                  className="w-12 h-12 rounded-full object-cover border-2 border-white/20"
                                  alt={t.name}
                                />
                              )}

                              <div className="text-left">
                                <div
                                  className="font-semibold text-sm"
                                  style={{ color: bg.isDark ? 'var(--dark-text)' : 'var(--text)' }}
                                >
                                  {t.name}
                                </div>

                                <div
                                  className="text-xs"
                                  style={{
                                    color: bg.isDark
                                      ? 'var(--dark-text-muted)'
                                      : 'var(--text-muted)',
                                  }}
                                >
                                  {t.role}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {testimonialItems.length > 1 && (
                        <div className="flex justify-center gap-2 mt-8">
                          {testimonialItems.map((_, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() => setTestimonialIdx(i)}
                              className={`h-2 rounded-full transition-all ${
                                i === safeTestimonialIdx
                                  ? 'bg-blue-400 w-6'
                                  : bg.isDark
                                    ? 'bg-white/20 w-2'
                                    : 'bg-slate-300 w-2'
                              }`}
                              aria-label={`Đánh giá ${i + 1}`}
                            />
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </section>
            );
          }

          if (sectionKey === 'news' && homeContent.news.isVisible) {
            const newsCfg = homeContent.news;
            const bg = resolveSectionBg(newsCfg.bgVariant, { background: 'var(--surface)' });
            return (
              <section
                key="news"
                data-home-section="news"
                className={`py-20 ${getHighlightClass('news')}`}
                style={bg.style}
              >
                <div className="max-w-7xl mx-auto px-6">
                  <div className="flex items-end justify-between mb-10">
                    <div>
                      <div
                        className={`text-xs font-bold uppercase tracking-widest mb-3 flex items-center gap-2 ${
                          bg.isDark ? 'text-blue-300' : ''
                        }`}
                        style={!bg.isDark ? { color: 'var(--primary)' } : undefined}
                      >
                        <Calendar size={14} /> {newsCfg.eyebrow}
                      </div>

                      <h2
                        className={`font-display text-3xl font-bold ${bg.isDark ? 'text-white' : ''}`}
                        style={!bg.isDark ? { color: 'var(--text)' } : undefined}
                      >
                        {newsCfg.title}
                      </h2>
                    </div>

                    {newsCfg.viewAllText && (
                      <HomeLink
                        isPreview={isPreview}
                        to={newsCfg.viewAllUrl || '/bai-viet'}
                        className={`text-sm font-semibold flex items-center gap-1.5 transition-opacity hover:opacity-80 ${
                          bg.isDark ? 'text-blue-300' : ''
                        }`}
                        style={!bg.isDark ? { color: 'var(--primary)' } : undefined}
                      >
                        {newsCfg.viewAllText} <ArrowRight size={14} />
                      </HomeLink>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {(posts.length > 0
                      ? posts.map((post) => ({
                          id: post.id,
                          title: post.title,
                          category: post.category?.name || 'Tin tức',
                          image:
                            post.featuredMedia ||
                            'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?w=400&h=250&fit=crop&auto=format',
                          date: post.publishedAt
                            ? new Date(post.publishedAt).toLocaleDateString('vi-VN')
                            : 'Mới cập nhật',
                          excerpt:
                            post.summary ||
                            'Xem chi tiết bài viết công nghệ và tin tức mới nhất...',
                          slug: post.slug,
                        }))
                      : defaultNews
                    ).map((item) => (
                      <HomeLink
                        key={item.id}
                        isPreview={isPreview}
                        to={`/bai-viet/${item.slug}`}
                        className="group block rounded-2xl overflow-hidden border hover:shadow-xl transition-all"
                        style={{
                          background: 'var(--surface)',
                          borderColor: 'var(--border)',
                        }}
                      >
                        <div
                          className="aspect-video overflow-hidden"
                          style={{ background: 'var(--surface-tertiary)' }}
                        >
                          <img
                            src={item.image}
                            alt={item.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        </div>

                        <div className="p-6">
                          <div className="flex items-center gap-2 mb-3">
                            <span
                              className="text-[11px] font-semibold px-2.5 py-1 rounded-full"
                              style={{
                                background: 'var(--primary-light)',
                                color: 'var(--primary-text)',
                              }}
                            >
                              {item.category}
                            </span>

                            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                              {item.date}
                            </span>
                          </div>

                          <h3
                            className="font-display font-semibold text-base leading-snug mb-2 group-hover:text-[var(--primary)] transition-colors line-clamp-2"
                            style={{ color: 'var(--text)' }}
                          >
                            {item.title}
                          </h3>

                          <p
                            className="text-xs sm:text-sm leading-relaxed line-clamp-2"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {item.excerpt}
                          </p>

                          <div
                            className="mt-4 text-xs sm:text-sm font-semibold flex items-center gap-1.5 group-hover:gap-2.5 transition-all"
                            style={{ color: 'var(--primary)' }}
                          >
                            Đọc tiếp <ArrowRight size={13} />
                          </div>
                        </div>
                      </HomeLink>
                    ))}
                  </div>
                </div>
              </section>
            );
          }

          if (sectionKey === 'cta' && homeContent.cta.isVisible) {
            const cta = homeContent.cta;
            const bg = resolveSectionBg(
              cta.bgVariant,
              { background: 'linear-gradient(135deg, #1d4ed8 0%, #2563eb 100%)' },
              true
            );
            return (
              <section
                key="cta"
                data-home-section="cta"
                className={`py-16 px-6 relative overflow-hidden ${getHighlightClass('cta')}`}
                style={bg.style}
              >
                <div className="max-w-4xl mx-auto text-center relative z-10">
                  <h2
                    className={`font-display text-3xl sm:text-4xl font-bold mb-4 ${
                      bg.isDark ? 'text-white' : ''
                    }`}
                    style={!bg.isDark ? { color: 'var(--text)' } : undefined}
                  >
                    {cta.title}
                  </h2>
                  {cta.description && (
                    <p
                      className={`text-sm sm:text-base mb-8 max-w-xl mx-auto ${
                        bg.isDark ? 'text-blue-100' : ''
                      }`}
                      style={!bg.isDark ? { color: 'var(--text-secondary)' } : undefined}
                    >
                      {cta.description}
                    </p>
                  )}

                  {cta.btnText && (
                    <HomeLink
                      isPreview={isPreview}
                      to={cta.btnUrl || generalInfo?.headerCtaUrl || '/lien-he'}
                      className={`inline-flex items-center gap-2 px-8 py-3.5 rounded-xl font-bold shadow-xl transition-all text-sm group ${
                        bg.isDark
                          ? 'text-slate-900 bg-white hover:bg-slate-100'
                          : 'hover:opacity-90'
                      }`}
                      style={
                        !bg.isDark
                          ? {
                              background: 'var(--primary)',
                              color: 'var(--primary-foreground)',
                            }
                          : undefined
                      }
                    >
                      <span>{cta.btnText}</span>
                      <ArrowRight
                        size={16}
                        className="group-hover:translate-x-1 transition-transform"
                      />
                    </HomeLink>
                  )}
                </div>
              </section>
            );
          }

          if (sectionKey.startsWith('custom:')) {
            const customId = sectionKey.slice(7);
            const blk = homeContent.customSections.find((s) => s.id === customId);
            if (!blk || !blk.isVisible) return null;

            const layout = blk.layout || (blk.imageUrl ? 'split-right' : 'center');
            const isDark = blk.bgVariant === 'dark' || blk.bgVariant === 'gradient';
            const bgStyle =
              blk.bgVariant === 'gradient'
                ? { background: 'linear-gradient(135deg, #1d4ed8 0%, #1e1b4b 100%)' }
                : blk.bgVariant === 'dark'
                  ? { background: 'var(--dark-background)' }
                  : blk.bgVariant === 'light'
                    ? { background: 'var(--surface-secondary)' }
                    : { background: 'var(--surface)' };

            const buttonsRow =
              blk.buttonText || blk.secondaryButtonText ? (
                <div
                  className={`flex flex-wrap items-center gap-3 ${
                    layout === 'center' || layout === 'cards' ? 'justify-center' : 'justify-start'
                  }`}
                >
                  {blk.buttonText && (
                    <HomeLink
                      isPreview={isPreview}
                      to={blk.buttonUrl || '/lien-he'}
                      className={`inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm transition-all ${
                        isDark
                          ? 'bg-white text-slate-900 hover:bg-slate-100 shadow-lg'
                          : 'hover:opacity-90 shadow-sm'
                      }`}
                      style={
                        !isDark
                          ? {
                              background: 'var(--primary)',
                              color: 'var(--primary-foreground)',
                            }
                          : undefined
                      }
                    >
                      <span>{blk.buttonText}</span>
                      <ArrowRight size={15} />
                    </HomeLink>
                  )}
                  {blk.secondaryButtonText && (
                    <HomeLink
                      isPreview={isPreview}
                      to={blk.secondaryButtonUrl || '/gioi-thieu'}
                      className={`inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm border transition-all ${
                        isDark ? 'border-white/30 text-white hover:bg-white/10' : 'hover:opacity-85'
                      }`}
                      style={
                        !isDark
                          ? {
                              borderColor: 'var(--border)',
                              color: 'var(--text)',
                              background: 'var(--surface)',
                            }
                          : undefined
                      }
                    >
                      <span>{blk.secondaryButtonText}</span>
                    </HomeLink>
                  )}
                </div>
              ) : null;

            const textCol = (
              <div className={layout === 'center' || layout === 'cards' ? 'text-center' : ''}>
                {blk.eyebrow && (
                  <div
                    className={`text-xs font-bold uppercase tracking-widest mb-3 inline-flex items-center gap-2 ${
                      isDark ? 'text-blue-300' : ''
                    }`}
                    style={!isDark ? { color: 'var(--primary)' } : undefined}
                  >
                    <Sparkles size={14} /> {blk.eyebrow}
                  </div>
                )}
                <h2
                  className={`font-display text-3xl lg:text-4xl font-bold leading-tight mb-5 ${
                    isDark ? 'text-white' : ''
                  }`}
                  style={!isDark ? { color: 'var(--text)' } : undefined}
                >
                  {blk.title}
                </h2>
                {blk.description && (
                  <p
                    className={`text-base leading-relaxed mb-8 whitespace-pre-line ${
                      layout === 'center' || layout === 'cards' ? 'max-w-2xl mx-auto' : ''
                    } ${isDark ? 'text-slate-200' : ''}`}
                    style={!isDark ? { color: 'var(--text-secondary)' } : undefined}
                  >
                    {blk.description}
                  </p>
                )}
                {layout !== 'cards' && buttonsRow}
              </div>
            );

            const imgCol = blk.imageUrl ? (
              <div className="overflow-hidden rounded-2xl border border-black/10 shadow-xl aspect-[16/10] bg-slate-900/5">
                <img src={blk.imageUrl} alt={blk.title} className="w-full h-full object-cover" />
              </div>
            ) : null;

            return (
              <section
                key={sectionKey}
                data-home-section={sectionKey}
                className={`py-20 px-6 ${getHighlightClass(sectionKey)}`}
                style={bgStyle}
              >
                <div className="max-w-7xl mx-auto">
                  {layout === 'cards' ? (
                    <div className="space-y-12">
                      {textCol}
                      {blk.cards && blk.cards.length > 0 && (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                          {blk.cards.map((card, cIdx) => {
                            const CardIcon = ICON_MAP[card.icon] || Sparkles;
                            const body = (
                              <div
                                className={`h-full rounded-2xl p-6 border transition-all hover:shadow-lg ${
                                  isDark ? 'bg-white/10 border-white/15 backdrop-blur-sm' : ''
                                }`}
                                style={
                                  !isDark
                                    ? { background: 'var(--surface)', borderColor: 'var(--border)' }
                                    : undefined
                                }
                              >
                                <div
                                  className={`w-11 h-11 rounded-xl flex items-center justify-center mb-4 ${
                                    isDark ? 'bg-blue-500/25 text-blue-200' : ''
                                  }`}
                                  style={
                                    !isDark
                                      ? {
                                          background: 'var(--primary-light)',
                                          color: 'var(--primary-text)',
                                        }
                                      : undefined
                                  }
                                >
                                  <CardIcon size={20} />
                                </div>
                                <h3
                                  className={`font-display font-semibold text-lg mb-2 ${
                                    isDark ? 'text-white' : ''
                                  }`}
                                  style={!isDark ? { color: 'var(--text)' } : undefined}
                                >
                                  {card.title}
                                </h3>
                                <p
                                  className={`text-sm leading-relaxed ${
                                    isDark ? 'text-slate-200' : ''
                                  }`}
                                  style={!isDark ? { color: 'var(--text-secondary)' } : undefined}
                                >
                                  {card.desc}
                                </p>
                              </div>
                            );
                            return card.url ? (
                              <HomeLink
                                key={cIdx}
                                isPreview={isPreview}
                                to={card.url}
                                className="block"
                              >
                                {body}
                              </HomeLink>
                            ) : (
                              <div key={cIdx}>{body}</div>
                            );
                          })}
                        </div>
                      )}
                      {buttonsRow}
                    </div>
                  ) : layout === 'center' || !blk.imageUrl ? (
                    <div className="max-w-4xl mx-auto">{textCol}</div>
                  ) : layout === 'split-left' ? (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
                      {imgCol}
                      {textCol}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
                      {textCol}
                      {imgCol}
                    </div>
                  )}
                </div>
              </section>
            );
          }

          return null;
        })}
    </div>
  );
}
