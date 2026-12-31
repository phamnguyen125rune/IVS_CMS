import { apiFetch } from '@/utils/api-client';

export interface Collaborator {
  collabId: number;
  collabName: string;
  description?: string;
  position: number;
  companyImage: string;
  visible: boolean;
}

export interface CollaboratorSettings {
  heroEyebrow: string;
  heroTitle: string;
  heroDescription: string;
  heroBgMode: string;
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
  ctaButtonText: string;
  ctaButtonUrl: string;

  ctaBgMode: 'theme' | 'custom_gradient' | 'image';
  ctaBgColorStart: string;
  ctaBgColorEnd: string;
  ctaBgImageUrl: string;
  ctaBgOverlayOpacity: number;
}

export interface CollaboratorPageData {
  settings: CollaboratorSettings;
  collaborators: Collaborator[];
}

interface CollaboratorSettingRecord {
  settingId: number;
  contentJson?: {
    settings?: Partial<CollaboratorSettings>;
  } | null;
  updatedAt?: string;
  updatedBy?: number | null;
}

const VALID_SECTIONS = ['hero', 'collaborators', 'cta'];

export const DEFAULT_COLLABORATOR_DATA: CollaboratorPageData = {
  settings: {
    heroEyebrow: 'Đối tác & Khách hàng',
    heroTitle: 'Đồng hành cùng sự phát triển',
    heroDescription:
      'Hơn 500+ doanh nghiệp hàng đầu đã tin tưởng và lựa chọn CMS làm đối tác chiến lược trong hành trình chuyển đổi số.',
    heroBgMode: 'theme',
    heroBgColorStart: '',
    heroBgColorEnd: '',
    heroBgImageUrl: '',
    heroBgOverlayOpacity: 60,

    columnsPerRow: 3,
    showHero: true,
    showCollaborators: true,
    showCta: true,
    sectionOrder: ['hero', 'collaborators', 'cta'],

    ctaTitle: 'Trở thành đối tác của chúng tôi',
    ctaDescription:
      'Cùng nhau xây dựng những giải pháp công nghệ mang tính đột phá và tạo ra giá trị bền vững cho doanh nghiệp.',
    ctaButtonText: 'Liên hệ hợp tác',
    ctaButtonUrl: '/lien-he',

    ctaBgMode: 'theme',
    ctaBgColorStart: '',
    ctaBgColorEnd: '',
    ctaBgImageUrl: '',
    ctaBgOverlayOpacity: 60,
  },
  collaborators: [],
};

function normalizeSectionOrder(order?: string[]): string[] {
  const validOrder = Array.isArray(order)
    ? order.filter((section) => typeof section === 'string' && VALID_SECTIONS.includes(section))
    : DEFAULT_COLLABORATOR_DATA.settings.sectionOrder;

  return [
    ...new Set(validOrder),
    ...VALID_SECTIONS.filter((section) => !validOrder.includes(section)),
  ];
}

function normalizeSettings(saved?: Partial<CollaboratorSettings>): CollaboratorSettings {
  const defaults = DEFAULT_COLLABORATOR_DATA.settings;

  const columns = Number(saved?.columnsPerRow);
  const heroOpacity = Number(saved?.heroBgOverlayOpacity);
  const ctaOpacity = Number(saved?.ctaBgOverlayOpacity);

  const validCtaBgModes = ['theme', 'custom_gradient', 'image'] as const;

  const ctaBgMode = validCtaBgModes.includes(saved?.ctaBgMode as (typeof validCtaBgModes)[number])
    ? saved!.ctaBgMode!
    : defaults.ctaBgMode;

  return {
    ...defaults,
    ...saved,

    heroBgOverlayOpacity: Number.isFinite(heroOpacity)
      ? Math.min(100, Math.max(0, heroOpacity))
      : defaults.heroBgOverlayOpacity,

    ctaBgMode,
    ctaBgOverlayOpacity: Number.isFinite(ctaOpacity)
      ? Math.min(100, Math.max(0, ctaOpacity))
      : defaults.ctaBgOverlayOpacity,

    ctaBgColorStart:
      typeof saved?.ctaBgColorStart === 'string' ? saved.ctaBgColorStart : defaults.ctaBgColorStart,

    ctaBgColorEnd:
      typeof saved?.ctaBgColorEnd === 'string' ? saved.ctaBgColorEnd : defaults.ctaBgColorEnd,

    ctaBgImageUrl:
      typeof saved?.ctaBgImageUrl === 'string' ? saved.ctaBgImageUrl : defaults.ctaBgImageUrl,

    columnsPerRow:
      Number.isInteger(columns) && columns >= 2 && columns <= 6 ? columns : defaults.columnsPerRow,

    showHero: typeof saved?.showHero === 'boolean' ? saved.showHero : defaults.showHero,

    showCollaborators:
      typeof saved?.showCollaborators === 'boolean'
        ? saved.showCollaborators
        : defaults.showCollaborators,

    showCta: typeof saved?.showCta === 'boolean' ? saved.showCta : defaults.showCta,

    sectionOrder: normalizeSectionOrder(saved?.sectionOrder),
  };
}

function normalizeCollaboratorData(
  collaborators?: Collaborator[] | null,
  savedSettings?: Partial<CollaboratorSettings>
): CollaboratorPageData {
  return {
    settings: normalizeSettings(savedSettings),
    collaborators: (collaborators ?? []).sort((a, b) => a.position - b.position),
  };
}

export const collaboratorService = {
  async getPublicCollaborators(): Promise<CollaboratorPageData> {
    const [collaboratorResult, settingsResult] = await Promise.all([
      apiFetch<Collaborator[] | { data?: Collaborator[] }>('/api/v1/collaborator'),
      apiFetch<CollaboratorSettingRecord>('/api/v1/collaborator-settings'),
    ]);

    const collaborators = Array.isArray(collaboratorResult)
      ? collaboratorResult
      : (collaboratorResult.data ?? []);

    return normalizeCollaboratorData(
      collaborators.filter((item) => item.visible),
      settingsResult?.contentJson?.settings
    );
  },
};
