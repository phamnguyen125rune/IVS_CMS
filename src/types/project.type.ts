import type { AboutColorTheme, AboutIconKey } from '@/types/about.type';

export type ProjectSectionKey =
  | 'meta'
  | 'results'
  | 'overview'
  | 'richContent'
  | 'challengeSolution'
  | 'gallery'
  | 'testimonial';

export type ProjectHeroBgMode = 'theme' | 'custom_gradient' | 'image';
export type ProjectResultsTheme = 'dark' | 'surface' | 'primary';

export interface ProjectMetaItem {
  key: 'client' | 'duration' | 'teamSize' | 'category' | 'custom';
  label: string;
  value: string;
  iconKey: AboutIconKey | string;
  colorTheme: AboutColorTheme | string;
  isActive: boolean;
}

export interface ProjectResultItem {
  id: string;
  metric: string;
  label: string;
  iconKey?: AboutIconKey | string;
  colorTheme?: AboutColorTheme | string;
  isActive: boolean;
}

export interface ProjectBulletItem {
  id: string;
  text: string;
  isActive: boolean;
}

export interface ProjectGalleryItem {
  id: string;
  imageUrl: string;
  caption?: string;
  isActive: boolean;
}

export interface ProjectTestimonial {
  quote: string;
  author: string;
  role: string;
  company: string;
  avatarUrl?: string;
}

export interface ProjectSettings {
  sectionOrder: ProjectSectionKey[];

  showHero: boolean;
  showMeta: boolean;
  showResults: boolean;
  showOverview: boolean;
  showRichContent: boolean;
  showChallengeSolution: boolean;
  showGallery: boolean;
  showTestimonial: boolean;
  showTechStack: boolean;
  showCta: boolean;
  showRelated: boolean;

  heroBgMode: ProjectHeroBgMode;
  heroBgColorStart?: string | null;
  heroBgColorEnd?: string | null;
  heroBgOverlayOpacity: number;
  duration?: string | null;
  teamSize?: string | null;
  websiteUrl?: string | null;
  heroPrimaryBtnText?: string | null;

  resultsTitle?: string | null;
  resultsColumns: 2 | 3 | 4;
  resultsTheme: ProjectResultsTheme;

  overviewTitle?: string | null;
  richContentTitle?: string | null;

  galleryTitle?: string | null;
  galleryColumns: 2 | 3 | 4;

  techStackTitle?: string | null;

  ctaTitle?: string | null;
  ctaDescription?: string | null;
  ctaBtnText?: string | null;
  ctaBtnUrl?: string | null;

  seoTitle?: string | null;
  seoDescription?: string | null;
  seoOgImageUrl?: string | null;
}

export interface ProjectContentData {
  schemaVersion?: number;
  settings: ProjectSettings;
  metaItems: ProjectMetaItem[];
  results: ProjectResultItem[];
  overviewParagraphs: string[];
  richContentHtml: string;
  challengesTitle: string;
  challenges: ProjectBulletItem[];
  solutionsTitle: string;
  solutions: ProjectBulletItem[];
  gallery: ProjectGalleryItem[];
  testimonial: ProjectTestimonial | null;
  technologies: string[];
}

export interface ProjectCategoryRecord {
  categoryId: number;
  categoryName: string;
  slug: string;
  description?: string | null;
  displayOrder: number;
  isActive: boolean;
  projectCount?: number;
  createdAt?: string | null;
  createdBy?: number | null;
  updatedAt?: string | null;
  updatedBy?: number | null;
}

export interface ReqProjectCategoryDTO {
  categoryName: string;
  slug?: string;
  description?: string;
  displayOrder?: number;
  isActive?: boolean;
}

export interface ProjectRecord {
  projectId: number;
  title: string;
  slug: string;
  clientName?: string | null;
  categoryId?: number | null;
  category: string;
  year?: string | null;
  heroImageUrl?: string | null;
  summary?: string | null;
  contentJson?: string | null;
  isFeatured: boolean;
  displayOrder: number;
  isActive: boolean;
  createdAt?: string | null;
  createdBy?: number | null;
  updatedAt?: string | null;
  updatedBy?: number | null;
}

export interface ProjectDraft {
  projectId?: number;
  title: string;
  slug: string;
  clientName: string;
  categoryId?: number | null;
  category: string;
  year: string;
  heroImageUrl: string;
  summary: string;
  isFeatured: boolean;
  displayOrder: number;
  isActive: boolean;
  content: ProjectContentData;
}

export interface ReqProjectDTO {
  title: string;
  slug?: string;
  clientName?: string;
  categoryId?: number | null;
  category: string;
  year?: string;
  heroImageUrl?: string;
  summary?: string;
  contentJson?: string;
  isFeatured?: boolean;
  displayOrder?: number;
  isActive?: boolean;
}

export interface ProjectPaginationMeta {
  page: number;
  pageSize: number;
  pages: number;
  total: number;
}

export interface ProjectPaginationResult {
  meta: ProjectPaginationMeta;
  result: ProjectRecord[];
}
