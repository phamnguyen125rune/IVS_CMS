import Script from 'next/script';
import ClientFooter from '@/components/layout/client/ClientFooter';
import ClientNavbar from '@/components/layout/client/ClientNavbar';
import { settingService } from '@/services/setting.service';
import type { GeneralInfo } from '@/types/setting.type';

interface ClientLayoutProps {
  children: React.ReactNode;
  params: Promise<{
    language: string;
  }>;
}

export default async function ClientLayout({ children, params }: ClientLayoutProps) {
  const { language } = await params;
  const gaId = process.env.NEXT_PUBLIC_GA_ID;

  let initialGeneralInfo: GeneralInfo | null = null;
  try {
    const response = await settingService.getGeneralInfo({ cache: 'no-store' });
    initialGeneralInfo = response?.data ?? null;
  } catch {
    initialGeneralInfo = null;
  }

  return (
    <div className="flex min-h-screen flex-col">
      <ClientNavbar language={language} initialGeneralInfo={initialGeneralInfo} />

      <main className="flex-1">{children}</main>

      <ClientFooter language={language} initialGeneralInfo={initialGeneralInfo} />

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
    </div>
  );
}
