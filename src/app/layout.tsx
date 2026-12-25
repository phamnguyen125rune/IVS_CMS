import type { Metadata } from 'next';
import Script from 'next/script';
import './globals.css';

import { ToastProvider } from '@/components/ui/ToastProvider';

const APPEARANCE_THEME_SCRIPT = `
(() => {
  try {
    const theme = localStorage.getItem('theme');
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
    <html lang="vi" suppressHydrationWarning>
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
