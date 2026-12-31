import type { CSSProperties, ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';

import { LocalizedLink as Link } from '@/components/navigation/LocalizedLink';
import type { Collaborator, CollaboratorPageData } from '@/services/collaborator.service';

import '@/features/client/customers/styles/Customers.css';

interface CollaboratorViewProps {
  data: CollaboratorPageData;
  isPreview?: boolean;
}

export default function CollaboratorView({ data, isPreview = false }: CollaboratorViewProps) {
  const { collaborators, settings } = data;

  const activeCollaborators = collaborators
    .filter((item: Collaborator) => item.visible)
    .sort((a, b) => a.position - b.position);

  const getHeroBackground = (): CSSProperties => {
    const { heroBgMode, heroBgImageUrl, heroBgOverlayOpacity, heroBgColorStart, heroBgColorEnd } =
      settings;

    if (heroBgMode === 'image' && heroBgImageUrl.trim()) {
      const opacity = Math.max(0, Math.min(100, heroBgOverlayOpacity ?? 60)) / 100;

      return {
        background: `linear-gradient(rgba(0,0,0,${opacity}), rgba(0,0,0,${opacity})), url("${heroBgImageUrl}") center/cover no-repeat`,
      };
    }

    if (heroBgMode === 'custom_gradient') {
      return {
        background: `linear-gradient(135deg, ${
          heroBgColorStart || 'var(--hero-start)'
        }, ${heroBgColorEnd || 'var(--hero-middle)'})`,
      };
    }

    return {
      background: 'linear-gradient(135deg, var(--hero-start) 0%, var(--hero-middle) 100%)',
    };
  };

  // CTA Background
  const getCtaBackground = (): CSSProperties => {
    const { ctaBgMode, ctaBgImageUrl, ctaBgOverlayOpacity, ctaBgColorStart, ctaBgColorEnd } =
      settings;

    if (ctaBgMode === 'image' && ctaBgImageUrl?.trim()) {
      const opacity = Math.max(0, Math.min(100, ctaBgOverlayOpacity ?? 60)) / 100;

      return {
        background: `linear-gradient(rgba(0,0,0,${opacity}), rgba(0,0,0,${opacity})), url("${ctaBgImageUrl}") center/cover no-repeat`,
      };
    }

    if (ctaBgMode === 'custom_gradient') {
      return {
        background: `linear-gradient(135deg, ${
          ctaBgColorStart || '#0f172a'
        }, ${ctaBgColorEnd || '#1e3a5f'})`,
      };
    }

    return {
      background: 'linear-gradient(135deg, var(--hero-start) 0%, var(--hero-middle) 100%)',
    };
  };

  const renderHero = (): ReactNode => {
    if (!settings.showHero) return null;

    return (
      <section key="hero" className="py-16 lg:py-24" style={getHeroBackground()}>
        <div className="mx-auto max-w-7xl px-6 text-center">
          {settings.heroEyebrow && (
            <div className="mb-3 text-sm font-semibold uppercase tracking-widest !text-white">
              {settings.heroEyebrow}
            </div>
          )}

          <h1 className="mb-6 font-display text-4xl font-bold text-[var(--dark-text)] lg:text-5xl">
            {settings.heroTitle}
          </h1>

          <p className="mx-auto max-w-2xl text-lg text-[var(--dark-text-secondary)]">
            {settings.heroDescription}
          </p>
        </div>
      </section>
    );
  };

  const renderCollaborators = (): ReactNode => {
    if (!settings.showCollaborators) return null;

    if (activeCollaborators.length === 0 && !isPreview) {
      return null;
    }

    return (
      <section key="collaborators" className="bg-surface-secondary py-20">
        <div className="mx-auto max-w-7xl px-6">
          {activeCollaborators.length === 0 ? (
            <div className="flex justify-center py-16 text-text-muted">
              Chưa có thông tin đối tác.
            </div>
          ) : (
            <div
              className="customers-grid"
              style={
                {
                  '--columns-per-row': settings.columnsPerRow,
                } as CSSProperties
              }
            >
              {activeCollaborators.map((partner) => (
                <div key={partner.collabId} className="customer-card">
                  <div
                    className="customer-logo"
                    style={{
                      backgroundColor: '#ffffff',
                    }}
                  >
                    {partner.companyImage && (
                      <img
                        src={partner.companyImage}
                        alt={`Logo ${partner.collabName}`}
                        loading="lazy"
                      />
                    )}
                  </div>

                  {partner.description && (
                    <div className="customer-tooltip">
                      <div className="customer-tooltip-name">{partner.collabName}</div>

                      <div className="customer-tooltip-description">{partner.description}</div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    );
  };

  const renderCta = (): ReactNode => {
    if (!settings.showCta) return null;

    return (
      <section key="cta" className="border-t border-border py-16" style={getCtaBackground()}>
        <div className="mx-auto max-w-4xl px-6 text-center">
          <h2 className="mb-4 font-display text-3xl font-bold text-white">{settings.ctaTitle}</h2>

          <p className="mb-8 text-white/80">{settings.ctaDescription}</p>

          <Link
            to={settings.ctaButtonUrl || '/doi-tac'}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-8 py-3.5 font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            {settings.ctaButtonText}
            <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    );
  };

  const sectionRenderers: Record<string, () => ReactNode> = {
    hero: renderHero,
    collaborators: renderCollaborators,
    cta: renderCta,
  };

  const renderedSections = settings.sectionOrder
    .map((key) => sectionRenderers[key]?.())
    .filter(Boolean);

  if (renderedSections.length === 0 && isPreview) {
    return (
      <div className="@container bg-background p-16 text-center text-sm text-text-muted">
        Tất cả các khu vực đang bị ẩn.
      </div>
    );
  }

  return (
    <div
      className={`@container collaborator-view ${isPreview ? 'collaborator-view--preview' : ''}`}
      style={{ containerType: 'inline-size' }}
    >
      {renderedSections}
    </div>
  );
}
