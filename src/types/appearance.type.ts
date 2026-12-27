export type AppearanceScope = 'client' | 'admin';
export type ThemeMode = 'light' | 'dark';
export type AppearanceFontFamily = 'plusJakarta' | 'system' | 'serif' | 'mono';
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
  fontFamily: 'plusJakarta',
  layoutPreset: 'standard',
  adminContentPadding: {
    mobile: { horizontal: 16, vertical: 8 },
    tablet: { horizontal: 20, vertical: 10 },
    desktop: { horizontal: 36, vertical: 18 },
  },
};

export const APPEARANCE_FONTS: Record<AppearanceFontFamily, { label: string; stack: string }> = {
  plusJakarta: {
    label: 'Segoe UI',
    stack: "'Segoe UI', Tahoma, Arial, sans-serif",
  },
  system: {
    label: 'System UI',
    stack: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Tahoma, Arial, sans-serif",
  },
  serif: {
    label: 'Arial',
    stack: "Arial, 'Helvetica Neue', sans-serif",
  },
  mono: {
    label: 'Tahoma',
    stack: 'Tahoma, Arial, sans-serif',
  },
};
