'use client';

/* eslint-disable @next/next/no-img-element */

import type { ReactNode } from 'react';
import { ArrowRight, ExternalLink, Mail } from 'lucide-react';
import { LocalizedLink as Link } from '@/components/navigation/LocalizedLink';
import {
  getAboutColorThemeClass,
  getAboutIconComponent,
  isExternalUrl,
  isSafeUrl,
  normalizeSectionOrder,
  TEAM_GRID_CLASS_MAP,
  VALUES_GRID_CLASS_MAP,
} from '@/features/about/about.constants';
import type { AboutBgVariant, AboutPageData, AboutSectionKey } from '@/types/about.type';

interface AboutViewProps {
  data: AboutPageData;
  isPreview?: boolean;
}

function getSectionBgClass(variant?: AboutBgVariant | string): string {
  return variant === 'surface' ? 'bg-surface' : 'bg-background';
}

function ActionButton({
  text,
  url,
  variant = 'primary',
  isPreview = false,
}: {
  text?: string | null;
  url?: string | null;
  variant?: 'primary' | 'secondary';
  isPreview?: boolean;
}) {
  if (!text?.trim() || !isSafeUrl(url)) return null;
  const href = url!.trim();
  const className =
    variant === 'primary'
      ? 'inline-flex items-center gap-2 rounded-xl px-6 py-3 font-semibold transition-opacity hover:opacity-90'
      : 'inline-flex items-center gap-2 rounded-xl border border-white/40 px-6 py-3 font-semibold text-white transition-colors hover:bg-white/10';

  const style =
    variant === 'primary'
      ? {
          background: 'var(--primary-button-background)',
          color: 'var(--primary-button-text)',
        }
      : undefined;

  if (isPreview) {
    return (
      <span className={className} style={style}>
        {text} {variant === 'primary' && <ArrowRight size={15} />}
      </span>
    );
  }

  if (isExternalUrl(href)) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={className} style={style}>
        {text} {variant === 'primary' && <ArrowRight size={15} />}
      </a>
    );
  }

  return (
    <Link to={href} className={className} style={style}>
      {text} {variant === 'primary' && <ArrowRight size={15} />}
    </Link>
  );
}

/** Shared presentational component rendered identically on /about and in Admin Live Preview. */
export default function AboutView({ data, isPreview = false }: AboutViewProps) {
  const { settings } = data;
  const activeValues = (data.values || []).filter((item) => item.isActive);
  const activeTimeline = (data.timeline || []).filter((item) => item.isActive);
  const activeTeam = (data.team || []).filter((item) => item.isActive);
  const order = normalizeSectionOrder(settings.sectionOrder);

  const renderHero = (): ReactNode => {
    if (!settings.showHero) return null;

    const bgMode = settings.heroBgMode || 'theme';
    const hasHeroImage = bgMode === 'image' && isSafeUrl(settings.heroBgImageUrl);
    const startColor = settings.heroBgColorStart || '#0f172a';
    const endColor = settings.heroBgColorEnd || '#1e3a5f';
    const overlayOpacity = Math.max(0, Math.min(100, settings.heroBgOverlayOpacity ?? 60)) / 100;

    const backgroundStyle =
      bgMode === 'custom_gradient'
        ? { background: `linear-gradient(135deg, ${startColor} 0%, ${endColor} 100%)` }
        : bgMode === 'image'
          ? { background: 'var(--dark-background)' }
          : {
              background: 'linear-gradient(135deg, var(--hero-start) 0%, var(--hero-middle) 100%)',
            };

    return (
      <section
        key="hero"
        className="relative overflow-hidden py-20 @5xl:py-28"
        style={backgroundStyle}
      >
        {hasHeroImage && (
          <>
            <img
              src={settings.heroBgImageUrl!}
              alt={settings.heroTitle}
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-slate-950" style={{ opacity: overlayOpacity }} />
          </>
        )}

        <div className="relative z-10 mx-auto max-w-4xl px-6 text-center">
          {settings.heroEyebrow && (
            <div className="mb-3 text-sm font-semibold uppercase tracking-widest text-blue-400">
              {settings.heroEyebrow}
            </div>
          )}

          <h1 className="mb-5 font-display text-4xl font-bold text-white @5xl:text-5xl">
            {settings.heroTitle}
          </h1>

          {settings.heroDescription && (
            <p className="mx-auto max-w-2xl text-lg leading-relaxed text-slate-300">
              {settings.heroDescription}
            </p>
          )}

          {(settings.heroPrimaryBtnText || settings.heroSecondaryBtnText) && (
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <ActionButton
                text={settings.heroPrimaryBtnText}
                url={settings.heroPrimaryBtnUrl}
                variant="primary"
                isPreview={isPreview}
              />
              <ActionButton
                text={settings.heroSecondaryBtnText}
                url={settings.heroSecondaryBtnUrl}
                variant="secondary"
                isPreview={isPreview}
              />
            </div>
          )}
        </div>
      </section>
    );
  };

  const renderValues = (): ReactNode => {
    if (!settings.showValues) return null;
    if (activeValues.length === 0 && !isPreview) return null;

    const gridClass = VALUES_GRID_CLASS_MAP[settings.valuesColumns] || VALUES_GRID_CLASS_MAP[3];

    return (
      <section key="values" className={`py-20 ${getSectionBgClass(settings.valuesBgVariant)}`}>
        <div className="mx-auto max-w-7xl px-6">
          {(settings.valuesEyebrow || settings.valuesTitle || settings.valuesDescription) && (
            <div className="mx-auto mb-12 max-w-2xl text-center">
              {settings.valuesEyebrow && (
                <div className="mb-3 text-sm font-semibold uppercase tracking-widest text-primary-text">
                  {settings.valuesEyebrow}
                </div>
              )}
              {settings.valuesTitle && (
                <h2 className="font-display text-3xl font-bold text-text">
                  {settings.valuesTitle}
                </h2>
              )}
              {settings.valuesDescription && (
                <p className="mt-3 text-text-muted">{settings.valuesDescription}</p>
              )}
            </div>
          )}

          {activeValues.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-text-muted">
              Chưa có thẻ giá trị nào đang hiển thị.
            </div>
          ) : (
            <div className={`grid gap-6 ${gridClass}`}>
              {activeValues.map((item) => {
                const Icon = getAboutIconComponent(item.iconKey);
                return (
                  <div
                    key={item.valueId}
                    className="rounded-2xl border border-border bg-surface p-8"
                  >
                    <div
                      className={`mb-5 flex h-12 w-12 items-center justify-center rounded-2xl ${getAboutColorThemeClass(item.colorTheme)}`}
                    >
                      <Icon size={22} />
                    </div>
                    <h3 className="mb-3 font-display text-xl font-bold text-text">{item.title}</h3>
                    <p className="leading-relaxed text-text-muted">{item.description}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    );
  };

  const renderTimeline = (): ReactNode => {
    if (!settings.showTimeline) return null;
    if (activeTimeline.length === 0 && !isPreview) return null;

    return (
      <section key="timeline" className={`py-20 ${getSectionBgClass(settings.timelineBgVariant)}`}>
        <div className="mx-auto max-w-4xl px-6">
          {(settings.timelineEyebrow || settings.timelineTitle || settings.timelineDescription) && (
            <div className="mx-auto mb-14 max-w-2xl text-center">
              {settings.timelineEyebrow && (
                <div className="mb-3 text-sm font-semibold uppercase tracking-widest text-primary-text">
                  {settings.timelineEyebrow}
                </div>
              )}
              {settings.timelineTitle && (
                <h2 className="font-display text-3xl font-bold text-text">
                  {settings.timelineTitle}
                </h2>
              )}
              {settings.timelineDescription && (
                <p className="mt-3 text-text-muted">{settings.timelineDescription}</p>
              )}
            </div>
          )}

          {activeTimeline.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-text-muted">
              Chưa có mốc lịch sử nào đang hiển thị.
            </div>
          ) : (
            <div className="relative">
              <div className="absolute bottom-0 left-2 top-0 w-0.5 bg-border @3xl:left-1/2 @3xl:-translate-x-1/2" />

              {activeTimeline.map((item, i) => {
                const isEven = i % 2 === 0;
                const hasImg = isSafeUrl(item.imageUrl);
                return (
                  <div
                    key={item.timelineId}
                    className={`relative mb-10 flex items-start gap-4 @3xl:items-center @3xl:gap-8 ${
                      isEven ? '@3xl:flex-row' : '@3xl:flex-row-reverse'
                    }`}
                  >
                    <div className="z-10 mt-5 h-4 w-4 shrink-0 rounded-full border-4 border-primary bg-surface @3xl:hidden" />

                    <div className={`flex-1 ${isEven ? '@3xl:text-right' : '@3xl:text-left'}`}>
                      <div className="inline-block w-full rounded-2xl border border-border bg-surface p-5 text-left @3xl:w-auto @3xl:max-w-sm">
                        <div
                          className={`mb-1 text-sm font-bold text-primary-text ${isEven ? '@3xl:text-right' : ''}`}
                        >
                          {item.yearLabel}
                        </div>
                        <h4
                          className={`mb-1 font-display font-semibold text-text ${isEven ? '@3xl:text-right' : ''}`}
                        >
                          {item.title}
                        </h4>
                        <p className={`text-sm text-text-muted ${isEven ? '@3xl:text-right' : ''}`}>
                          {item.description}
                        </p>
                        {hasImg && (
                          <img
                            src={item.imageUrl!}
                            alt={item.title}
                            className="mt-3 h-36 w-full rounded-xl object-cover"
                          />
                        )}
                      </div>
                    </div>

                    <div className="z-10 hidden h-4 w-4 shrink-0 rounded-full border-4 border-primary bg-surface @3xl:block" />
                    <div className="hidden flex-1 @3xl:block" />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    );
  };

  const renderTeam = (): ReactNode => {
    if (!settings.showTeam) return null;
    if (activeTeam.length === 0 && !isPreview) return null;

    const gridClass = TEAM_GRID_CLASS_MAP[settings.teamColumns] || TEAM_GRID_CLASS_MAP[6];

    return (
      <section key="team" className={`py-20 ${getSectionBgClass(settings.teamBgVariant)}`}>
        <div className="mx-auto max-w-7xl px-6">
          {(settings.teamEyebrow || settings.teamTitle || settings.teamDescription) && (
            <div className="mx-auto mb-12 max-w-2xl text-center">
              {settings.teamEyebrow && (
                <div className="mb-3 text-sm font-semibold uppercase tracking-widest text-primary-text">
                  {settings.teamEyebrow}
                </div>
              )}
              {settings.teamTitle && (
                <h2 className="font-display text-3xl font-bold text-text">{settings.teamTitle}</h2>
              )}
              {settings.teamDescription && (
                <p className="mt-3 text-text-muted">{settings.teamDescription}</p>
              )}
            </div>
          )}

          {activeTeam.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-text-muted">
              Chưa có thành viên nào đang hiển thị.
            </div>
          ) : (
            <div className={`grid gap-5 ${gridClass}`}>
              {activeTeam.map((member) => {
                const hasLinkedin = isSafeUrl(member.linkedinUrl);
                const hasEmail = Boolean(member.email?.trim());
                return (
                  <div key={member.memberId} className="group text-center">
                    <div className="relative mb-4 aspect-square overflow-hidden rounded-2xl bg-surface-tertiary">
                      <img
                        src={member.avatarUrl}
                        alt={member.fullName}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 flex flex-col items-center justify-end gap-2 bg-blue-900/50 p-3 opacity-0 transition-opacity group-hover:opacity-100">
                        {member.bio && (
                          <p className="line-clamp-3 text-[11px] leading-snug text-white/95">
                            {member.bio}
                          </p>
                        )}
                        {(hasLinkedin || hasEmail) && !isPreview && (
                          <div className="flex items-center gap-2">
                            {hasEmail && (
                              <a
                                href={`mailto:${member.email!.trim()}`}
                                className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-white transition-colors hover:bg-white/35"
                                title={member.email!}
                              >
                                <Mail size={13} />
                              </a>
                            )}
                            {hasLinkedin && (
                              <a
                                href={member.linkedinUrl!.trim()}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-white transition-colors hover:bg-white/35"
                                title="LinkedIn"
                              >
                                <ExternalLink size={13} />
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    <h4 className="font-display text-sm font-semibold text-text">
                      {member.fullName}
                    </h4>
                    <p className="mt-0.5 text-xs text-text-muted">{member.roleTitle}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    );
  };

  const renderCta = (): ReactNode => {
    if (!settings.showCta) return null;

    const imageOpacity = Math.max(0, Math.min(100, settings.ctaOverlayOpacity ?? 60)) / 100;
    const hasImage = isSafeUrl(settings.ctaImageUrl);

    return (
      <section key="cta" className="py-0">
        <div
          className="relative h-80 overflow-hidden"
          style={{ background: 'var(--dark-background)' }}
        >
          {hasImage && (
            <img
              src={settings.ctaImageUrl!}
              alt={settings.ctaImageAlt || settings.ctaTitle || 'CTA Banner'}
              className="h-full w-full object-cover"
              style={{ opacity: imageOpacity }}
            />
          )}

          <div className="absolute inset-0 flex items-center justify-center px-6 text-center">
            <div className="max-w-2xl">
              {settings.ctaTitle && (
                <h2 className="mb-4 font-display text-3xl font-bold text-white">
                  {settings.ctaTitle}
                </h2>
              )}
              {settings.ctaDescription && (
                <p className="mx-auto mb-6 max-w-xl text-base text-slate-300">
                  {settings.ctaDescription}
                </p>
              )}
              <div className="flex flex-wrap items-center justify-center gap-3">
                <ActionButton
                  text={settings.ctaPrimaryBtnText}
                  url={settings.ctaPrimaryBtnUrl}
                  variant="primary"
                  isPreview={isPreview}
                />
                <ActionButton
                  text={settings.ctaSecondaryBtnText}
                  url={settings.ctaSecondaryBtnUrl}
                  variant="secondary"
                  isPreview={isPreview}
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  };

  const sectionRenderers: Record<AboutSectionKey, () => ReactNode> = {
    hero: renderHero,
    values: renderValues,
    timeline: renderTimeline,
    team: renderTeam,
    cta: renderCta,
  };

  const renderedSections = order.map((key) => sectionRenderers[key]()).filter(Boolean);

  if (renderedSections.length === 0 && isPreview) {
    return (
      <div className="@container bg-background p-16 text-center text-sm text-text-muted">
        Tất cả các khu vực đang bị ẩn.
      </div>
    );
  }

  return <div className="@container">{renderedSections}</div>;
}
