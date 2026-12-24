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
  const gaId = process.env.NEXT_PUBLIC_GA_ID;

  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        <Script id="appearance-theme-init" strategy="beforeInteractive">
          {APPEARANCE_THEME_SCRIPT}
        </Script>
      </head>
      <body className="font-sans antialiased">
        <ToastProvider>{children}</ToastProvider>
        {gaId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${gaId}');
              `}
            </Script>
          </>
        )}
      </body>
    </html>
  );
}
