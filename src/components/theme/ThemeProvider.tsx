'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { flushSync } from 'react-dom';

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
  '--admin-content-padding-x-mobile': string;
  '--admin-content-padding-y-mobile': string;
  '--admin-content-padding-x-tablet': string;
  '--admin-content-padding-y-tablet': string;
  '--admin-content-padding-x-desktop': string;
  '--admin-content-padding-y-desktop': string;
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
  colorScheme: 'light' | 'dark';
}

const AppearanceContext = createContext<AppearanceContextValue | null>(null);

const CLIENT_THEME_STORAGE_KEY = 'client_theme';
const ADMIN_THEME_STORAGE_KEY = 'theme';
const THEME_TRANSITION_CLASS = 'theme-transitioning';
const THEME_WIPE_CLASS = 'theme-wipe-transition';
const THEME_TRANSITION_DURATION_MS = 380;
const CLIENT_APPEARANCE_RELOAD_DELAY_MS = 1200;

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => {
    finished: Promise<void>;
  };
};

function applyDocumentTheme(themeMode: ThemeMode) {
  const isDark = themeMode === 'dark';
  const root = document.documentElement;
  root.classList.toggle('dark', isDark);
  root.style.backgroundColor = isDark ? '#0f172a' : '#ffffff';
  root.style.colorScheme = isDark ? 'dark' : 'light';
}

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
  const [loadingThemeMode, setLoadingThemeMode] = useState<ThemeMode>(initialAppearance.themeMode);
  const previousThemeModeRef = useRef<ThemeMode | null>(null);
  const transitionTimerRef = useRef<number | null>(null);
  const handledByViewTransitionRef = useRef(false);
  const activeTransitionIdRef = useRef(0);

  useEffect(() => {
    try {
      if (scope === 'client') {
        const savedClientTheme = sessionStorage.getItem(CLIENT_THEME_STORAGE_KEY);
        if (savedClientTheme === 'light' || savedClientTheme === 'dark') {
          setLoadingThemeMode(savedClientTheme);
          setAppearance((prev) =>
            prev.themeMode === savedClientTheme ? prev : { ...prev, themeMode: savedClientTheme }
          );
        }
        return;
      }

      const savedTheme = localStorage.getItem(ADMIN_THEME_STORAGE_KEY);
      if (savedTheme === 'light' || savedTheme === 'dark') {
        setLoadingThemeMode(savedTheme);
      }
    } catch (error) {
      console.error('Không thể tải tùy chọn theme từ trình duyệt:', error);
    }
  }, [scope]);

  useEffect(() => {
    if (scope !== 'client' || typeof EventSource === 'undefined') {
      return;
    }

    let reloadTimer: number | null = null;
    const eventSource = new EventSource('/api/appearance/client/events');

    const handleAppearanceUpdated = (event: MessageEvent<string>) => {
      if (reloadTimer !== null) return;
      let message = 'Giao diện vừa được cập nhật. Đang tải lại trang...';
      try {
        const payload = JSON.parse(event.data) as { message?: string };
        if (payload?.message) {
          message = `${payload.message}`;
        }
      } catch {
        // Ignore malformed SSE payload and still reload with default notice
      }
      toast.info(message);
      reloadTimer = window.setTimeout(() => {
        window.location.reload();
      }, CLIENT_APPEARANCE_RELOAD_DELAY_MS);
    };

    eventSource.addEventListener('appearance_updated', handleAppearanceUpdated);

    return () => {
      if (reloadTimer !== null) {
        window.clearTimeout(reloadTimer);
      }
      eventSource.removeEventListener('appearance_updated', handleAppearanceUpdated);
      eventSource.close();
    };
  }, [scope, toast]);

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

  const applyAppearanceWithTransition = useCallback(
    (next: AppearanceConfig) => {
      const themeChanged = next.themeMode !== appearance.themeMode;
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const viewTransitionDoc =
        typeof document !== 'undefined' ? (document as ViewTransitionDocument) : null;

      if (
        !themeChanged ||
        prefersReducedMotion ||
        !viewTransitionDoc?.startViewTransition ||
        viewTransitionDoc.visibilityState !== 'visible'
      ) {
        setAppearance(next);
        return;
      }

      const root = viewTransitionDoc.documentElement;
      const transitionId = ++activeTransitionIdRef.current;
      handledByViewTransitionRef.current = true;
      root.classList.remove(THEME_TRANSITION_CLASS);
      root.classList.add(THEME_WIPE_CLASS);

      const transition = viewTransitionDoc.startViewTransition(() => {
        flushSync(() => {
          setAppearance(next);
        });
        applyDocumentTheme(next.themeMode);
      });

      transition.finished
        .catch(() => {})
        .finally(() => {
          if (activeTransitionIdRef.current === transitionId) {
            root.classList.remove(THEME_WIPE_CLASS);
          }
        });
    },
    [appearance.themeMode]
  );

  const toggleTheme = useCallback(() => {
    const previous = appearance;
    const next = {
      ...previous,
      themeMode: (previous.themeMode === 'light' ? 'dark' : 'light') as ThemeMode,
    };
    applyAppearanceWithTransition(next);

    if (scope === 'client') {
      try {
        sessionStorage.setItem(CLIENT_THEME_STORAGE_KEY, next.themeMode);
      } catch (error) {
        console.error('Không thể lưu theme theo phiên trên trình duyệt:', error);
        toast.error('Không thể lưu lựa chọn theme cho phiên hiện tại.');
      }
      return;
    }

    appearanceService
      .saveAdminAppearance(next)
      .then(() => {
        try {
          localStorage.setItem(ADMIN_THEME_STORAGE_KEY, next.themeMode);
        } catch (error) {
          console.error('Không thể lưu theme Admin vào trình duyệt:', error);
        }
      })
      .catch((error: unknown) => {
        console.error('Không thể lưu theme Admin:', error);
        applyAppearanceWithTransition(previous);
        toast.error('Không thể lưu theme Admin.');
      });
  }, [appearance, applyAppearanceWithTransition, scope, toast]);

  const contextValue = useMemo(
    () => ({ appearance, setAppearance: applyAppearanceWithTransition, toggleTheme }),
    [appearance, applyAppearanceWithTransition, toggleTheme]
  );
  const style = useMemo(() => createAppearanceStyle(appearance), [appearance]);
  const activeThemeMode = isAppearanceReady ? appearance.themeMode : loadingThemeMode;

  useEffect(() => {
    applyDocumentTheme(activeThemeMode);
  }, [activeThemeMode]);

  useEffect(() => {
    if (!isAppearanceReady) return;

    const currentThemeMode = appearance.themeMode;
    const previousThemeMode = previousThemeModeRef.current;
    previousThemeModeRef.current = currentThemeMode;

    if (previousThemeMode === null || previousThemeMode === currentThemeMode) {
      return;
    }

    if (handledByViewTransitionRef.current) {
      handledByViewTransitionRef.current = false;
      return;
    }

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const root = document.documentElement;
    root.classList.add(THEME_TRANSITION_CLASS);

    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
    }
    transitionTimerRef.current = window.setTimeout(() => {
      root.classList.remove(THEME_TRANSITION_CLASS);
      transitionTimerRef.current = null;
    }, THEME_TRANSITION_DURATION_MS);
  }, [appearance.themeMode, isAppearanceReady]);

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
      }
      document.documentElement.classList.remove(THEME_TRANSITION_CLASS, THEME_WIPE_CLASS);
    };
  }, []);

  if (!isAppearanceReady) {
    return (
      <div
        className={`flex min-h-screen items-center justify-center ${
          loadingThemeMode === 'dark' ? 'bg-slate-950 text-slate-300' : 'bg-slate-50 text-slate-600'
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
    '--admin-content-padding-x-mobile': `${appearance.adminContentPadding.mobile.horizontal}px`,
    '--admin-content-padding-y-mobile': `${appearance.adminContentPadding.mobile.vertical}px`,
    '--admin-content-padding-x-tablet': `${appearance.adminContentPadding.tablet.horizontal}px`,
    '--admin-content-padding-y-tablet': `${appearance.adminContentPadding.tablet.vertical}px`,
    '--admin-content-padding-x-desktop': `${appearance.adminContentPadding.desktop.horizontal}px`,
    '--admin-content-padding-y-desktop': `${appearance.adminContentPadding.desktop.vertical}px`,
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
    colorScheme: isDark ? 'dark' : 'light',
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
