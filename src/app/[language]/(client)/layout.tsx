import Script from 'next/script';
import ClientFooter from '@/components/layout/client/ClientFooter';
import ClientNavbar from '@/components/layout/client/ClientNavbar';
import { ThemeProvider } from '@/components/theme/ThemeProvider';
import { DEFAULT_APPEARANCE, type AppearanceConfig } from '@/types/appearance.type';
import { appearanceService } from '@/services/appearance.service';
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
  let initialAppearance: AppearanceConfig = DEFAULT_APPEARANCE;
  try {
    const response = await settingService.getGeneralInfo({ cache: 'no-store' });
    initialGeneralInfo = response?.data ?? null;
  } catch (error) {
    console.error('Không thể tải thông tin chung cho trang khách hàng:', error);
    initialGeneralInfo = null;
  }
  try {
    initialAppearance = await appearanceService.getClientAppearance({ cache: 'no-store' });
  } catch (error) {
    console.error('Không thể tải cấu hình giao diện Client:', error);
  }

  return (
    <ThemeProvider scope="client" initialAppearance={initialAppearance}>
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
    </ThemeProvider>
  );
}
