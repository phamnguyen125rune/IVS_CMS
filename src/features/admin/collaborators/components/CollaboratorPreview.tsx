'use client';

import { useCallback, useState } from 'react';
import { Layers, Megaphone, Sparkles, Users } from 'lucide-react';

import type { Collaborator } from '@/types/collaborator.type';

import CollaboratorPreviewPane from './CollaboratorPreviewPane';
import CollaboratorLayoutTab from './tabs/CollaboratorLayoutTab';
import CollaboratorHeroTab from './tabs/CollaboratorHeroTab';
import CollaboratorListTab from './tabs/CollaboratorListTab';
import CollaboratorCtaTab from './tabs/CollaboratorCtaTab';

export interface CollaboratorSettings {
  heroEyebrow: string;
  heroTitle: string;
  heroDescription: string;
  heroBgMode: 'theme' | 'image' | 'custom_gradient';
  heroBgColorStart: string;
  heroBgColorEnd: string;
  heroBgImageUrl: string;
  heroBgOverlayOpacity: number;

  columnsPerRow: number;
  showHero: boolean;
  showCollaborators: boolean;
  showCta: boolean;
  sectionOrder: string[];

  ctaTitle: string;
  ctaDescription: string;

  ctaBgMode: 'theme' | 'image' | 'custom_gradient';
  ctaBgColorStart: string;
  ctaBgColorEnd: string;
  ctaBgImageUrl: string;
  ctaBgOverlayOpacity: number;

  ctaButtonText: string;
  ctaButtonUrl: string;

  [key: string]: unknown;
}

interface Props {
  collaborators: Collaborator[];
  settings: CollaboratorSettings;
  onSettingsChange: (settings: Partial<CollaboratorSettings>) => void;
  saving: boolean;
}

type TabKey = 'layout' | 'hero' | 'collaborators' | 'cta';

const TABS = [
  { key: 'layout', label: 'Bố cục', icon: Layers },
  { key: 'hero', label: 'Hero', icon: Sparkles },
  { key: 'collaborators', label: 'Đối tác', icon: Users },
  { key: 'cta', label: 'CTA', icon: Megaphone },
] as const;

export default function CollaboratorPreview({
  collaborators,
  settings,
  onSettingsChange,
  saving,
}: Props) {
  const [activeTab, setActiveTab] = useState<TabKey>('layout');

  const visibleCount = collaborators.filter((item) => item.visible).length;

  const update = useCallback(
    (patch: Partial<CollaboratorSettings>) => {
      onSettingsChange(patch);
    },
    [onSettingsChange]
  );

  return (
    <div className="min-w-0 space-y-5">
      <div className="flex items-center gap-1.5 overflow-x-auto border-b border-border pb-1">
        {TABS.map(({ key, label, icon: Icon }) => {
          const active = activeTab === key;

          return (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              role="tab"
              aria-selected={active}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-t-xl border-b-2 px-3.5 py-2 text-sm font-medium transition-colors ${
                active
                  ? 'border-primary bg-primary-light text-primary-text'
                  : 'border-transparent text-text-secondary hover:bg-hover hover:text-text'
              }`}
            >
              <Icon size={15} />
              {label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(360px,45%)]">
        <div className="min-w-0">
          {activeTab === 'layout' && (
            <CollaboratorLayoutTab settings={settings} disabled={saving} onChange={update} />
          )}

          {activeTab === 'hero' && (
            <CollaboratorHeroTab settings={settings} disabled={saving} onChange={update} />
          )}

          {activeTab === 'collaborators' && (
            <CollaboratorListTab
              settings={settings}
              visibleCount={visibleCount}
              disabled={saving}
              onChange={update}
            />
          )}

          {activeTab === 'cta' && (
            <CollaboratorCtaTab settings={settings} disabled={saving} onChange={update} />
          )}
        </div>

        <div className="min-w-0">
          <CollaboratorPreviewPane
            data={{
              collaborators,
              settings,
            }}
          />
        </div>
      </div>
    </div>
  );
}
