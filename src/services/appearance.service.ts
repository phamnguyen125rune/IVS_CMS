import { apiFetch } from '@/utils/api-client';
import type {
  AppearanceConfig,
  AppearanceFontFamily,
  LayoutPreset,
  ThemeMode,
} from '@/types/appearance.type';

interface AppearanceResponse {
  statusCode: number;
  message: string;
  data?: AppearanceConfig;
}

function getAppearanceData(response: AppearanceResponse): AppearanceConfig {
  const config = response?.data;
  const valid =
    config &&
    (['light', 'dark'] as ThemeMode[]).includes(config.themeMode) &&
    /^#[0-9a-fA-F]{6}$/.test(config.primaryColor) &&
    (['plusJakarta', 'system', 'serif', 'mono'] as AppearanceFontFamily[]).includes(
      config.fontFamily
    ) &&
    (['compact', 'standard', 'wide'] as LayoutPreset[]).includes(config.layoutPreset);

  if (!valid) {
    throw new Error('Backend trả về cấu hình giao diện không hợp lệ.');
  }
  return config;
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
