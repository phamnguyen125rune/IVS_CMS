export type AboutSectionKey = 'hero' | 'values' | 'timeline' | 'team' | 'cta';

export type AboutBgVariant = 'background' | 'surface';

export type AboutHeroBgMode = 'theme' | 'custom_gradient' | 'image';

export type AboutIconKey =
  | 'Target'
  | 'Eye'
  | 'Heart'
  | 'Shield'
  | 'Sparkles'
  | 'Award'
  | 'Users'
  | 'Lightbulb'
  | 'Rocket'
  | 'Globe'
  | 'CheckCircle2'
  | 'Zap'
  | 'Compass'
  | 'Star'
  | 'Briefcase'
  | 'Code2';

export type AboutColorTheme =
  | 'blue'
  | 'violet'
  | 'rose'
  | 'emerald'
  | 'amber'
  | 'cyan'
  | 'indigo'
  | 'slate';

export interface AboutSettings {
  settingId?: number;
  sectionOrder: AboutSectionKey[];
  showHero: boolean;
  showValues: boolean;
  showTimeline: boolean;
  showTeam: boolean;
  showCta: boolean;

  heroEyebrow?: string | null;
  heroTitle: string;
  heroDescription?: string | null;
  heroBgMode: AboutHeroBgMode;
  heroBgColorStart?: string | null;
  heroBgColorEnd?: string | null;
  heroBgImageUrl?: string | null;
  heroBgOverlayOpacity: number;
  heroPrimaryBtnText?: string | null;
  heroPrimaryBtnUrl?: string | null;
  heroSecondaryBtnText?: string | null;
  heroSecondaryBtnUrl?: string | null;

  valuesEyebrow?: string | null;
  valuesTitle?: string | null;
  valuesDescription?: string | null;
  valuesColumns: number;
  valuesBgVariant: AboutBgVariant;

  timelineEyebrow?: string | null;
  timelineTitle?: string | null;
  timelineDescription?: string | null;
  timelineBgVariant: AboutBgVariant;

  teamEyebrow?: string | null;
  teamTitle?: string | null;
  teamDescription?: string | null;
  teamColumns: number;
  teamBgVariant: AboutBgVariant;

  ctaTitle?: string | null;
  ctaDescription?: string | null;
  ctaImageUrl?: string | null;
  ctaImageAlt?: string | null;
  ctaOverlayOpacity: number;
  ctaPrimaryBtnText?: string | null;
  ctaPrimaryBtnUrl?: string | null;
  ctaSecondaryBtnText?: string | null;
  ctaSecondaryBtnUrl?: string | null;

  seoTitle?: string | null;
  seoDescription?: string | null;
  seoOgImageUrl?: string | null;

  createdAt?: string;
  updatedAt?: string;
}

export interface AboutValueItem {
  valueId: number;
  iconKey: AboutIconKey | string;
  colorTheme: AboutColorTheme | string;
  title: string;
  description: string;
  displayOrder: number;
  isActive: boolean;
}

export interface AboutTimelineItem {
  timelineId: number;
  yearLabel: string;
  title: string;
  description: string;
  imageUrl?: string | null;
  displayOrder: number;
  isActive: boolean;
}

export interface AboutTeamMember {
  memberId: number;
  fullName: string;
  roleTitle: string;
  avatarUrl: string;
  bio?: string | null;
  email?: string | null;
  linkedinUrl?: string | null;
  displayOrder: number;
  isActive: boolean;
}

export interface AboutPageData {
  settings: AboutSettings;
  values: AboutValueItem[];
  timeline: AboutTimelineItem[];
  team: AboutTeamMember[];
}

export type ReqUpdateAboutSettings = Omit<AboutSettings, 'settingId' | 'createdAt' | 'updatedAt'>;

export interface ReqAboutValue {
  iconKey: string;
  colorTheme: string;
  title: string;
  description: string;
  displayOrder?: number;
  isActive: boolean;
}

export interface ReqAboutTimeline {
  yearLabel: string;
  title: string;
  description: string;
  imageUrl?: string | null;
  displayOrder?: number;
  isActive: boolean;
}

export interface ReqAboutTeam {
  fullName: string;
  roleTitle: string;
  avatarUrl: string;
  bio?: string | null;
  email?: string | null;
  linkedinUrl?: string | null;
  displayOrder?: number;
  isActive: boolean;
}

export interface AboutApiResponse<T> {
  statusCode: number;
  message?: string;
  data: T;
  error?: string;
}
