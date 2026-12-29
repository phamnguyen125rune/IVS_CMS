export type AppearanceScope = 'client' | 'admin';
export type ThemeMode = 'light' | 'dark';
export type AppearanceFontFamily = 'inter' | 'beVietnamPro' | 'plusJakarta' | 'roboto';
export type LayoutPreset = 'compact' | 'standard' | 'wide';

export interface AdminContentPadding {
  mobile: { horizontal: number; vertical: number };
  tablet: { horizontal: number; vertical: number };
  desktop: { horizontal: number; vertical: number };
}

export interface AppearanceConfig {
  themeMode: ThemeMode;
  primaryColor: string;
  fontFamily: AppearanceFontFamily;
  layoutPreset: LayoutPreset;
  adminContentPadding: AdminContentPadding;
}

export const DEFAULT_APPEARANCE: AppearanceConfig = {
  themeMode: 'light',
  primaryColor: '#2563eb',
  fontFamily: 'inter',
  layoutPreset: 'standard',
  adminContentPadding: {
    mobile: { horizontal: 16, vertical: 8 },
    tablet: { horizontal: 20, vertical: 10 },
    desktop: { horizontal: 36, vertical: 18 },
  },
};

export const APPEARANCE_FONTS: Record<AppearanceFontFamily, { label: string; stack: string }> = {
  inter: {
    label: 'Inter',
    stack: "var(--font-inter), 'Segoe UI', Tahoma, Arial, sans-serif",
  },
  beVietnamPro: {
    label: 'Be Vietnam Pro',
    stack: "var(--font-be-vietnam-pro), 'Segoe UI', Tahoma, Arial, sans-serif",
  },
  plusJakarta: {
    label: 'Plus Jakarta Sans',
    stack: "var(--font-plus-jakarta), 'Segoe UI', Tahoma, Arial, sans-serif",
  },
  roboto: {
    label: 'Roboto',
    stack: "var(--font-roboto), 'Segoe UI', Tahoma, Arial, sans-serif",
  },
};
