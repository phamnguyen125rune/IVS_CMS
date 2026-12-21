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
    </div>
  );
}
