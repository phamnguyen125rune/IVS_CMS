import type { Metadata } from 'next';
import { Be_Vietnam_Pro, Inter, Plus_Jakarta_Sans, Roboto } from 'next/font/google';
import Script from 'next/script';
import './globals.css';

import { ToastProvider } from '@/components/ui/ToastProvider';

const inter = Inter({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-be-vietnam-pro',
  display: 'swap',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const roboto = Roboto({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-roboto',
  display: 'swap',
});

const APPEARANCE_THEME_SCRIPT = `
(() => {
  try {
    const isAdminRoute = /^\\/[^/]+\\/admin(\\/|$)/.test(window.location.pathname) || window.location.pathname.startsWith('/admin');
    const theme = isAdminRoute
      ? localStorage.getItem('theme')
      : sessionStorage.getItem('client_theme');
    if (theme !== 'light' && theme !== 'dark') return;
    const isDark = theme === 'dark';
    const root = document.documentElement;
    root.classList.toggle('dark', isDark);
    root.style.backgroundColor = isDark ? '#0f172a' : '#ffffff';
    root.style.colorScheme = isDark ? 'dark' : 'light';
  } catch {}
})();
`;

export const metadata: Metadata = {
  title: 'CMS',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="vi"
      className={`${inter.variable} ${beVietnamPro.variable} ${plusJakartaSans.variable} ${roboto.variable}`}
      suppressHydrationWarning
    >
      <head>
        <Script id="appearance-theme-init" strategy="beforeInteractive">
          {APPEARANCE_THEME_SCRIPT}
        </Script>
      </head>
      <body className="font-sans antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
