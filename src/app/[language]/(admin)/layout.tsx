'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Globe } from 'lucide-react';

import AdminFooter from '@/components/layout/admin/AdminFooter';
import AdminHeader from '@/components/layout/admin/AdminHeader';
import {
  AdminPageHeaderProvider,
  type AdminPageHeaderInfo,
} from '@/components/layout/admin/AdminPageHeaderContext';
import AdminRouteGuard from '@/components/layout/admin/AdminRouteGuard';
import AdminSidebar from '@/components/layout/admin/AdminSidebar';
import SessionEventsListener from '@/components/layout/admin/SessionEventsListener';
import { ThemeProvider } from '@/components/theme/ThemeProvider';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [pageHeader, setPageHeader] = useState<AdminPageHeaderInfo | null>(null);
  const params = useParams();
  const language = typeof params?.language === 'string' ? params.language : 'vi';

  const toggleSidebar = () => {
    setSidebarOpen((current) => !current);
  };

  return (
    <AdminRouteGuard>
      <ThemeProvider scope="admin">
        <SessionEventsListener />
        <div className="flex h-screen h-dvh overflow-hidden bg-surface-secondary font-sans text-text">
          <AdminSidebar sidebarOpen={sidebarOpen} onToggle={toggleSidebar} />

          <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
            <AdminHeader
              language={language}
              sidebarOpen={sidebarOpen}
              onToggleSidebar={toggleSidebar}
              pageHeader={pageHeader}
            />

            <AdminPageHeaderProvider setPageHeader={setPageHeader}>
              <main className="admin-content-area min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto bg-surface-secondary">
                {children}
              </main>
            </AdminPageHeaderProvider>

            <AdminFooter />

            <Link
              href={`/${language}`}
              target="_blank"
              rel="noopener noreferrer"
              className="fixed right-3 bottom-3 z-40 flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-medium text-primary-foreground shadow-lg transition-all hover:-translate-y-1 hover:bg-primary-hover sm:right-6 sm:bottom-6 sm:px-5"
            >
              <Globe size={20} />
              <span className="hidden sm:inline">Xem trang Khách hàng</span>
            </Link>
          </div>
        </div>
      </ThemeProvider>
    </AdminRouteGuard>
  );
}
