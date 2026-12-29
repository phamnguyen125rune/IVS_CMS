import { apiFetch } from '@/utils/api-client';
import type {
  AdminContentPadding,
  AppearanceConfig,
  AppearanceFontFamily,
  LayoutPreset,
  ThemeMode,
} from '@/types/appearance.type';
import { DEFAULT_APPEARANCE } from '@/types/appearance.type';

interface AppearanceResponse {
  statusCode: number;
  message: string;
  data?: AppearanceConfig;
}

const LEGACY_FONT_MAP: Record<string, AppearanceFontFamily> = {
  system: 'inter',
  serif: 'beVietnamPro',
  mono: 'roboto',
};

function normalizeFontFamily(value: unknown): AppearanceFontFamily | null {
  if (typeof value !== 'string') return null;
  if ((['inter', 'beVietnamPro', 'plusJakarta', 'roboto'] as string[]).includes(value)) {
    return value as AppearanceFontFamily;
  }
  return LEGACY_FONT_MAP[value] ?? null;
}

function getAppearanceData(response: AppearanceResponse): AppearanceConfig {
  const config = response?.data;
  const adminContentPadding = config?.adminContentPadding ?? DEFAULT_APPEARANCE.adminContentPadding;
  const fontFamily = normalizeFontFamily(config?.fontFamily);
  const valid =
    config &&
    (['light', 'dark'] as ThemeMode[]).includes(config.themeMode) &&
    /^#[0-9a-fA-F]{6}$/.test(config.primaryColor) &&
    fontFamily !== null &&
    (['compact', 'standard', 'wide'] as LayoutPreset[]).includes(config.layoutPreset) &&
    isAdminContentPadding(adminContentPadding);

  if (!valid || fontFamily === null) {
    throw new Error('Backend trả về cấu hình giao diện không hợp lệ.');
  }
  return { ...config, fontFamily, adminContentPadding };
}

function isAdminContentPadding(value: unknown): value is AdminContentPadding {
  if (typeof value !== 'object' || value === null) return false;

  const isValidPadding = (padding: unknown) => {
    if (typeof padding !== 'object' || padding === null) return false;
    if (!('horizontal' in padding) || !('vertical' in padding)) return false;

    return [padding.horizontal, padding.vertical].every(
      (side) => typeof side === 'number' && Number.isInteger(side) && side >= 0 && side <= 128
    );
  };

  return (
    'mobile' in value &&
    isValidPadding(value.mobile) &&
    'tablet' in value &&
    isValidPadding(value.tablet) &&
    'desktop' in value &&
    isValidPadding(value.desktop)
  );
}

export const appearanceService = {
  getClientAppearance: async (options: RequestInit = {}) => {
    const response = await apiFetch<AppearanceResponse>('/api/v1/appearance/client', options);
    return getAppearanceData(response);
  },

  saveClientAppearance: async (config: AppearanceConfig) => {
    const response = await apiFetch<AppearanceResponse>('/api/v1/appearance/client', {
      method: 'PUT',
      body: JSON.stringify(config),
    });
    return getAppearanceData(response);
  },

  getAdminAppearance: async (options: RequestInit = {}) => {
    const response = await apiFetch<AppearanceResponse>('/api/v1/appearance/admin/me', options);
    return getAppearanceData(response);
  },

  saveAdminAppearance: async (config: AppearanceConfig) => {
    const response = await apiFetch<AppearanceResponse>('/api/v1/appearance/admin/me', {
      method: 'PUT',
      body: JSON.stringify(config),
    });
    return getAppearanceData(response);
  },
};
