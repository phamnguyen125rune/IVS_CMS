'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
} from 'react';

import { useToast } from '@/components/ui';
import { appearanceService } from '@/services/appearance.service';
import {
  APPEARANCE_FONTS,
  DEFAULT_APPEARANCE,
  type AppearanceConfig,
  type AppearanceScope,
  type ThemeMode,
} from '@/types/appearance.type';

interface AppearanceContextValue {
  appearance: AppearanceConfig;
  setAppearance: (appearance: AppearanceConfig) => void;
  toggleTheme: () => void;
}

interface AppearanceStyle extends CSSProperties {
  '--appearance-content-width': string;
  '--appearance-admin-content-width': string;
  '--background': string;
  '--foreground': string;
  '--primary': string;
  '--primary-hover': string;
  '--primary-light': string;
  '--primary-soft': string;
  '--primary-text': string;
  '--primary-foreground': string;
  '--text': string;
  '--text-secondary': string;
  '--text-muted': string;
  '--text-placeholder': string;
  '--text-inverse': string;
  '--surface': string;
  '--surface-secondary': string;
  '--surface-tertiary': string;
  '--border': string;
  '--border-light': string;
  '--border-strong': string;
  '--hover': string;
  '--active': string;
  '--font-sans': string;
  '--font-display': string;
  '--appearance-font-family': string;
}

const AppearanceContext = createContext<AppearanceContextValue | null>(null);

const LAYOUT_WIDTHS = {
  compact: { client: '64rem', admin: '48rem' },
  standard: { client: '80rem', admin: '64rem' },
  wide: { client: '96rem', admin: '80rem' },
} as const;

export function ThemeProvider({
  children,
  scope,
  initialAppearance = DEFAULT_APPEARANCE,
}: {
  children: React.ReactNode;
  scope: AppearanceScope;
  initialAppearance?: AppearanceConfig;
}) {
  const toast = useToast();
  const [appearance, setAppearance] = useState(initialAppearance);
  const [isAppearanceReady, setIsAppearanceReady] = useState(scope === 'client');
  const [loadingThemeMode, setLoadingThemeMode] = useState<ThemeMode>(
    initialAppearance.themeMode
  );

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('theme');
      if (savedTheme === 'light' || savedTheme === 'dark') {
        setLoadingThemeMode(savedTheme);
      }
    } catch (error) {
      console.error('Không thể tải tùy chọn theme từ trình duyệt:', error);
    }
  }, []);

  useEffect(() => {
    let active = true;

    setIsAppearanceReady(scope === 'client');
    if (scope === 'client') {
      return () => {
        active = false;
      };
    }

    appearanceService
      .getAdminAppearance({ cache: 'no-store' })
      .then((savedAppearance) => {
        if (active) {
          try {
            localStorage.setItem('theme', savedAppearance.themeMode);
          } catch (error) {
            console.error('Không thể lưu theme vào trình duyệt:', error);
          }
          setLoadingThemeMode(savedAppearance.themeMode);
          setAppearance(savedAppearance);
          setIsAppearanceReady(true);
        }
      })
      .catch((error: unknown) => {
        console.error('Không thể tải giao diện cá nhân Admin:', error);
        if (active) {
          setAppearance(DEFAULT_APPEARANCE);
          setIsAppearanceReady(true);
          toast.error('Không thể tải giao diện cá nhân Admin.');
        }
      });

    return () => {
      active = false;
    };
  }, [scope, toast]);

  const toggleTheme = useCallback(() => {
    const previous = appearance;
    const next = {
      ...previous,
      themeMode: (previous.themeMode === 'light' ? 'dark' : 'light') as ThemeMode,
    };
    setAppearance(next);

    if (scope === 'client') {
      try {
        localStorage.setItem('theme', next.themeMode);
      } catch (error) {
        console.error('Không thể lưu theme trên trình duyệt:', error);
        toast.error('Không thể lưu lựa chọn theme trên trình duyệt.');
      }
      return;
    }

    appearanceService
      .saveAdminAppearance(next)
      .then(() => {
        try {
          localStorage.setItem('theme', next.themeMode);
        } catch (error) {
          console.error('Không thể lưu theme Admin vào trình duyệt:', error);
        }
      })
      .catch((error: unknown) => {
        console.error('Không thể lưu theme Admin:', error);
        setAppearance(previous);
        toast.error('Không thể lưu theme Admin.');
      });
  }, [appearance, scope, toast]);

  const contextValue = useMemo(
    () => ({ appearance, setAppearance, toggleTheme }),
    [appearance, toggleTheme]
  );
  const style = useMemo(() => createAppearanceStyle(appearance), [appearance]);

  if (!isAppearanceReady) {
    return (
      <div
        className={`flex min-h-screen items-center justify-center ${
          loadingThemeMode === 'dark'
            ? 'bg-slate-950 text-slate-300'
            : 'bg-slate-50 text-slate-600'
        }`}
      >
        Đang tải giao diện...
      </div>
    );
  }

  return (
    <AppearanceContext.Provider value={contextValue}>
      <div
        className={`appearance-scope ${scope === 'admin' ? 'admin-appearance' : 'client-appearance'} ${
          appearance.themeMode === 'dark' ? 'dark' : ''
        }`}
        data-appearance-scope={scope}
        data-layout={appearance.layoutPreset}
        style={style}
      >
        {children}
      </div>
    </AppearanceContext.Provider>
  );
}

export function useTheme() {
  const context = useAppearance();
  return {
    theme: context.appearance.themeMode,
    toggleTheme: context.toggleTheme,
  };
}

export function useAppearance() {
  const context = useContext(AppearanceContext);
  if (!context) {
    throw new Error('useAppearance must be used inside ThemeProvider');
  }
  return context;
}

export function createAppearanceStyle(appearance: AppearanceConfig): AppearanceStyle {
  const isDark = appearance.themeMode === 'dark';
  const primary = appearance.primaryColor;
  const widths = LAYOUT_WIDTHS[appearance.layoutPreset];
  const font = APPEARANCE_FONTS[appearance.fontFamily].stack;
  const primaryLight = mixHex(primary, isDark ? '#0f172a' : '#ffffff', isDark ? 32 : 10);
  const primarySoft = mixHex(primary, isDark ? '#0f172a' : '#ffffff', isDark ? 48 : 20);

  return {
    '--appearance-content-width': widths.client,
    '--appearance-admin-content-width': widths.admin,
    '--background': isDark ? '#0f172a' : '#ffffff',
    '--foreground': isDark ? '#f8fafc' : '#0f172a',
    '--primary': primary,
    '--primary-hover': `color-mix(in srgb, ${primary} 82%, ${isDark ? 'white' : 'black'})`,
    '--primary-light': primaryLight,
    '--primary-soft': primarySoft,
    '--primary-text': getContrastingTextColor(primaryLight),
    '--primary-foreground': getContrastingTextColor(primary),
    '--text': isDark ? '#f8fafc' : '#1e293b',
    '--text-secondary': isDark ? '#cbd5e1' : '#475569',
    '--text-muted': isDark ? '#94a3b8' : '#64748b',
    '--text-placeholder': isDark ? '#64748b' : '#94a3b8',
    '--text-inverse': isDark ? '#0f172a' : '#ffffff',
    '--surface': isDark ? '#1e293b' : '#ffffff',
    '--surface-secondary': isDark ? '#0f172a' : '#f8fafc',
    '--surface-tertiary': isDark ? '#334155' : '#f1f5f9',
    '--border': isDark ? '#334155' : '#e2e8f0',
    '--border-light': isDark ? '#1e293b' : '#f1f5f9',
    '--border-strong': isDark ? '#475569' : '#cbd5e1',
    '--hover': isDark ? '#334155' : '#f8fafc',
    '--active': primaryLight,
    '--font-sans': font,
    '--font-display': font,
    '--appearance-font-family': font,
  };
}

function getContrastingTextColor(hexColor: string): string {
  const channels = hexColor.slice(1).match(/.{2}/g);
  if (!channels || channels.length !== 3) return '#0f172a';

  const [red, green, blue] = channels.map((channel) => {
    const value = Number.parseInt(channel, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  const darkContrast = (luminance + 0.05) / 0.05;
  const lightContrast = 1.05 / (luminance + 0.05);
  return darkContrast >= lightContrast ? '#0f172a' : '#ffffff';
}

function mixHex(foreground: string, background: string, foregroundPercent: number): string {
  const foregroundChannels = foreground.slice(1).match(/.{2}/g);
  const backgroundChannels = background.slice(1).match(/.{2}/g);
  if (!foregroundChannels || !backgroundChannels) return background;

  const mix = foregroundChannels.map((channel, index) => {
    const front = Number.parseInt(channel, 16);
    const back = Number.parseInt(backgroundChannels[index], 16);
    const result = Math.round((front * foregroundPercent + back * (100 - foregroundPercent)) / 100);
    return result.toString(16).padStart(2, '0');
  });
  return `#${mix.join('')}`;
}
