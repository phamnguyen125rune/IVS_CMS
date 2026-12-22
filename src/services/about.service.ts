import { apiFetch } from '@/utils/api-client';
import {
  DEFAULT_ABOUT_DATA,
  normalizeSectionOrder,
} from '@/components/pages/about/about.constants';
import type { AboutApiResponse, AboutPageData } from '@/types/about.type';

interface AboutPageRecord {
  aboutId?: number;
  contentJson?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

function parseAboutContent(record?: AboutPageRecord | null): AboutPageData {
  if (!record?.contentJson) {
    return DEFAULT_ABOUT_DATA;
  }
  try {
    const parsed = JSON.parse(record.contentJson) as Partial<AboutPageData>;
    return {
      settings: {
        ...DEFAULT_ABOUT_DATA.settings,
        ...(parsed.settings || {}),
        sectionOrder: normalizeSectionOrder(parsed.settings?.sectionOrder),
      },
      values: Array.isArray(parsed.values) ? parsed.values : [],
      timeline: Array.isArray(parsed.timeline) ? parsed.timeline : [],
      team: Array.isArray(parsed.team) ? parsed.team : [],
    };
  } catch {
    return DEFAULT_ABOUT_DATA;
  }
}

export const aboutService = {
  /** Public: 1 single GET returning active About page content. */
  async getPublicAbout(): Promise<AboutPageData> {
    const res = await apiFetch<AboutApiResponse<AboutPageRecord>>('/api/v1/about/public');
    return parseAboutContent(res?.data);
  },

  /** Admin: 1 single GET returning full About page draft (including hidden items). */
  async getAdminAbout(): Promise<AboutPageData> {
    const res = await apiFetch<AboutApiResponse<AboutPageRecord>>('/api/v1/about');
    return parseAboutContent(res?.data);
  },

  /** Admin: 1 single atomic PUT saving the entire page (settings + values + timeline + team). */
  async saveAbout(data: AboutPageData): Promise<AboutPageData> {
    const payload: AboutPageData = {
      settings: {
        ...data.settings,
        heroTitle: data.settings.heroTitle.trim(),
        sectionOrder: normalizeSectionOrder(data.settings.sectionOrder),
      },
      values: data.values.map((item, idx) => ({ ...item, displayOrder: idx })),
      timeline: data.timeline.map((item, idx) => ({ ...item, displayOrder: idx })),
      team: data.team.map((item, idx) => ({ ...item, displayOrder: idx })),
    };
    const res = await apiFetch<AboutApiResponse<AboutPageRecord>>('/api/v1/about', {
      method: 'PUT',
      body: JSON.stringify({ contentJson: JSON.stringify(payload) }),
    });
    return parseAboutContent(res?.data);
  },
};
